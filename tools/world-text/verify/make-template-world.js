#!/usr/bin/env node
'use strict';
// ブロックエンティティ（入れ物の中身・看板の文字・旗の柄など）の形を、実機から取るための「置く場所」のワールドを作る（統合版）。
//
// 入れ物などを並べ、隣の看板に「何を入れるか」を書いておく。統合版で、そのとおりに入れて（置いて）、エクスポートしたものを
// `to-text` すると、ブロックエンティティの形が分かる。看板の文字は、convert の看板の変換（Java → 統合版）で作っている。
//
// 使い方:
//   node verify/make-template-world.js --java-text <Java版のテキストフォルダ（world/）> --bedrock-base <統合版の土台（bedrock-base/）> --out <出力フォルダ> [--set be|blocks]
//   --set be: ブロックエンティティ（入れ物の中身・看板・旗など）。blocks: まだ変換できないブロック（花・銅のゴーレム像・竹・リピーターなど）
// 出力: <out>/bedrock-world/（統合版のワールド）、<out>/GUIDE.md（置く場所の一覧）
//
// 足場は y=106 の石、ブロックは y=107。金のブロックは「ここに自分で置く」の目印（変換できないブロックや、自分で置く必要があるもの）。
const fs = require('fs');
const path = require('path');
const os = require('os');
const { formatJava } = require('../src/convert/state');
const { encodeStorage } = require('../src/convert/chunks');
const { convertText } = require('../src/convert');
const { importWorld } = require('../src/world');

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const javaTextDir = arg('--java-text');
const bedrockBase = arg('--bedrock-base');
const outDir = arg('--out');
const setName = arg('--set') || 'be';
if (!javaTextDir || !bedrockBase || !outDir) {
  console.error('使い方: node verify/make-template-world.js --java-text <world/> --bedrock-base <bedrock-base/> --out <出力フォルダ>');
  process.exit(2);
}

const PLATFORM_Y = 106;
const Y = 107;
const SIZE = 96; // 6x6 チャンク
const S = (name, props = {}) => formatJava(`minecraft:${name}`, props);
const STONE = 'minecraft:stone';
const GOLD = 'minecraft:gold_block';

const blocks = new Map();
const entities = new Map(); // "x,y,z" → Java のブロックエンティティ（SNBT）
const put = (x, y, z, state) => blocks.set(`${x},${y},${z}`, state);
const q = JSON.stringify;
/** 立て看板（文字は南向き = 南側から読める）。lines は最大4行 */
const sign = (x, z, lines) => {
  const l = [0, 1, 2, 3].map((i) => lines[i] || '');
  put(x, Y, z, S('oak_sign', { rotation: '0', waterlogged: 'false' }));
  entities.set(`${x},${Y},${z}`, `{back_text:{color:"black",has_glowing_text:0b,messages:["","","",""]},front_text:{color:"black",has_glowing_text:0b,messages:[${l.map(q).join(',')}]},id:"minecraft:sign",is_waxed:0b}`);
};

const stations = [];
/** 1つの置き場。item(x, z) でブロックを置き、signs（最大2枚）を、右隣（x+2, x+3）に立てる */
function station(title, note, signs, item, width = 1) {
  const i = stations.length;
  const x = 3 + 20 * (i % 3);
  const z = 7 + 10 * Math.floor(i / 3);
  item(x, z);
  signs.forEach((lines, k) => { const sx = x + Math.max(2, width + 1) + k; if (sx >= SIZE - 1) throw new Error(`看板が足場の外に出ます: ${title}`); sign(sx, z, lines); }); // 看板は、置き場の右隣（置き場の幅の分、右）
  stations.push({ x, z, title, note });
}
const marker = (x, z, n = 1) => { for (let k = 0; k < n; k++) put(x + k, Y, z, GOLD); };
const sh = (f) => S('chiseled_bookshelf', { facing: f, slot_0_occupied: 'false', slot_1_occupied: 'false', slot_2_occupied: 'false', slot_3_occupied: 'false', slot_4_occupied: 'false', slot_5_occupied: 'false' });

function setBE() {
station('チェスト', '4種類のアイテムを、別のスロットに入れる（普通のアイテム、道具、名前つき、エンチャントつき）。', [
  ['チェスト', '①りんご', '②ダイヤの剣', '③名前つきの石'], ['④エンチャント', 'のついた剣', '全部ちがう', 'スロットへ'],
], (x, z) => put(x, Y, z, S('chest', { facing: 'south', type: 'single', waterlogged: 'false' })));
station('大きいチェスト', '金のブロックの上に、チェストを2個並べて置き、片方にりんごを入れる（2個がつながる形を確認する）。', [
  ['大きいチェスト', '金ブロックの', '上に2個並べ', '片方にりんご'],
], (x, z) => marker(x, z, 2));
station('彫り込み本棚', '本を3冊（上段の左、下段の中央、下段の右）。', [
  ['彫り込み本棚', '本を3冊', '上段の左と', '下段の中央,右'],
], (x, z) => put(x, Y, z, sh('south')));
station('書見台', '本を1冊（書いた本があれば、それ）。', [
  ['書見台', '本を1冊', '書いた本が', 'あればそれ'],
], (x, z) => put(x, Y, z, S('lectern', { facing: 'south', has_book: 'false', powered: 'false' })));
station('醸造台', '瓶を3本（水の瓶など）。', [
  ['醸造台', '瓶を3本', '水の瓶など', ''],
], (x, z) => put(x, Y, z, S('brewing_stand', { has_bottle_0: 'false', has_bottle_1: 'false', has_bottle_2: 'false' })));
station('かまど', '材料と燃料を、1つずつ（燃やしている状態で）。', [
  ['かまど', '材料:鉄鉱石', '燃料:木炭', 'どちらも1つ'],
], (x, z) => put(x, Y, z, S('furnace', { facing: 'south', lit: 'false' })));
station('樽', 'アイテムを1つ。', [['樽', 'アイテムを', '1つ入れる', '']], (x, z) => put(x, Y, z, S('barrel', { facing: 'up', open: 'false' })));
station('ホッパー', 'アイテムを1つ。', [['ホッパー', 'アイテムを', '1つ入れる', '']], (x, z) => put(x, Y, z, S('hopper', { enabled: 'true', facing: 'down' })));
station('棚（shelf）', 'アイテムを1つ載せる。', [['棚', 'アイテムを', '1つ載せる', '']], (x, z) => put(x, Y, z, S('oak_shelf', { facing: 'south', powered: 'false', side_chain: 'unconnected', waterlogged: 'false' })));
station('シュルカーボックス', '2個それぞれに、アイテムを1つ入れる（色つきも）。', [
  ['シュルカー', 'ボックス2個', 'それぞれ', 'アイテム1つ'],
], (x, z) => { put(x, Y, z, S('shulker_box', { facing: 'up' })); put(x + 1, Y, z, S('red_shulker_box', { facing: 'up' })); });
station('モブスポナー', 'スポーンエッグを使って、ゾンビのスポナーにする。', [['モブスポナー', 'スポーンエッグ', 'でゾンビにする', '']], (x, z) => put(x, Y, z, S('spawner')));
station('コマンドブロック', 'コマンドを入れる（例: say てすと）。名前も付ける。', [
  ['コマンド', 'ブロック', 'say てすと', '名前もつける'],
], (x, z) => put(x, Y, z, S('command_block', { conditional: 'false', facing: 'south' })));
station('吊り看板（天井）', '石のブロックの下に、吊り看板を付けて、文字を書く。', [
  ['吊り看板', '石の下に付け', '文字を書く', ''],
], (x, z) => { put(x, Y + 1, z, STONE); });
station('吊り看板（壁）', '石のブロックの横に、壁用の吊り看板を付けて、文字を書く。', [
  ['壁の吊り看板', '石の横に付け', '文字を書く', ''],
], (x, z) => { put(x, Y, z, STONE); });
station('旗（壁）', '石のブロックの横に、旗を付ける。色と柄を2つ。', [
  ['壁の旗', '石の横に付け', '色と柄を2つ', ''],
], (x, z) => { put(x, Y, z, STONE); });
station('旗（立て）', '金のブロックの隣の地面に、旗を立てる。色と柄を2つ。', [
  ['立てた旗', '地面に立て', '色と柄を2つ', ''],
], (x, z) => marker(x, z));
station('飾り壺', '金のブロックの上に、飾り壺を置き、陶片を付ける。', [
  ['飾り壺', '金ブロックの', '上に置き', '陶片を付ける'],
], (x, z) => marker(x, z));
station('額縁', '金のブロックの横に、額縁を付けて、アイテムを入れる。', [
  ['額縁', '金ブロックの', '横に付け', 'アイテムを入れる'],
], (x, z) => marker(x, z));
station('頭（スカル）', '金のブロックの上に、プレイヤーの頭と、ゾンビの頭を、1つずつ。', [
  ['頭', '金ブロックの', '上に2個', 'プレイヤー,ゾンビ'],
], (x, z) => marker(x, z, 2));
}

function setBlocks() {
  const row = (x, z, xs, state = GOLD) => xs.forEach((dx) => put(x + dx, Y, z, state));
  station('ピンクのはなびら（量）', 'はなびらを、金ブロックの上に置く。左から 1個・2個・3個・4個（同じブロックに重ねて増やす）。全部、南に立って、北を向いて置く。', [
    ['ピンクの', 'はなびら', '左から1個,2個', '3個,4個'], ['南に立って', '北を向いて', '置く', ''],
  ], (x, z) => row(x, z, [0, 1, 2, 3]), 4);
  station('ピンクのはなびら（向き）', 'はなびら1個を、4つの向きで置く。左から: 南に立って北向き / 西に立って東向き / 北に立って南向き / 東に立って西向き。', [
    ['はなびら1個', '4つの向きで', '左から:', '南→北向き'], ['西→東向き', '北→南向き', '東→西向き', ''],
  ], (x, z) => row(x, z, [0, 1, 2, 3]), 4);
  station('wildflowers・落ち葉', '左から: wildflowers（花の群生のブロック。/give @s wildflowers）1個、落ち葉（leaf_litter。/give @s leaf_litter）1個。南に立って北向きに置く。', [
    ['wildflowers', 'と leaf_litter', '(落ち葉)を', '1個ずつ'], ['南から北向き', '/give @s', 'wildflowers', ''],
  ], (x, z) => row(x, z, [0, 1]), 2);
  station('銅のゴーレム像（ポーズ）', '像を、金ブロックの上に置く。左から 立つ・座る・走る・星形（ポーズは像を右クリックして変える）。南に立って北を向いて置く。', [
    ['銅の', 'ゴーレム像', '左から:立つ,', '座る,走る,星'], ['南に立って', '北を向いて', '置く', ''],
  ], (x, z) => row(x, z, [0, 1, 2, 3]), 4);
  station('銅のゴーレム像（向き）', '像（立つポーズ）を、4つの向きで置く。左から: 南から北向き / 西から東向き / 北から南向き / 東から西向き。', [
    ['ゴーレム像', '立つポーズを', '4つの向き', '南→北,西→東'], ['北→南', '東→西', '', ''],
  ], (x, z) => row(x, z, [0, 1, 2, 3]), 4);
  station('銅のゴーレム像（酸化・ろう引き）', '像を、4つの状態で置く。左から: 通常 / 少し酸化 / 風化 / 錆びた。あれば、ろう引きしたもの（金ブロックをもう1つ置いてある）。', [
    ['銅の像:', '通常,少し酸化', '風化,錆びた', '右端:ろう引き'],
  ], (x, z) => row(x, z, [0, 1, 2, 3, 4]), 5);
  station('薄いコケのカーペット', 'カーペットを3か所に置く。左: 単独 / 真ん中: 横に石を1段 / 右: 横に石を2段（石は、置いてある）。', [
    ['薄いコケの', 'カーペット', '左:単独', '中:横に石1段'], ['右:横に石2段', '石は置いて', 'ある', ''],
  ], (x, z) => { row(x, z, [0, 4, 8]); put(x + 5, Y + 1, z, STONE); put(x + 9, Y + 1, z, STONE); put(x + 9, Y + 2, z, STONE); }, 9);
  station('怪しげな砂・砂利', '左: 怪しげな砂、右: 怪しげな砂利を、1個ずつ置く。', [
    ['怪しげな砂', 'と怪しげな', '砂利を', '1個ずつ'],
  ], (x, z) => row(x, z, [0, 1]), 2);
  station('竹', '竹を3種類。左から: 苗（植えたばかり）/ 3ブロックの高さ（葉の小さい）/ 骨粉で育てた太い竹。', [
    ['竹3種類', '左から:苗,', '高さ3の竹,', '骨粉で育てた竹'],
  ], (x, z) => row(x, z, [0, 2, 4]), 5);
  station('リピーター', '遅延1〜4を、北向きで置く（左4つ）。そのあと、遅延1を4つの向きで（右4つ）。', [
    ['リピーター', '左4つ:遅延', '1〜4(北向き)', '右4つ:向き違い'], ['右4つは', '北,東,南,西', '向きで', ''],
  ], (x, z) => row(x, z, [0, 1, 2, 3, 5, 6, 7, 8]), 9);
  station('コンパレーター', '左から: 比較モード / 減算モード（前のたいまつをクリック）/ 比較で通電 / 減算で通電（後ろにレバーを置いて入れる）。北向き。', [
    ['コンパレー', 'ター4つ', '比較,減算,', '通電2つ'],
  ], (x, z) => row(x, z, [0, 1, 2, 3, 4]), 5);
  station('足場', '足場を3通り。左: 1個 / 真ん中: 3個積む / 右: 横に5個つなげる。', [
    ['足場', '左:1個', '中:3個積む', '右:横に5個'],
  ], (x, z) => row(x, z, [0, 2, 4]), 5);
  station('植木鉢', '植木鉢に、植物を入れる。左から: オークの苗 / ポピー / サボテン / 赤いキノコ。', [
    ['植木鉢4つ', '左から:苗,', 'ポピー,', 'サボテン,キノコ'],
  ], (x, z) => row(x, z, [0, 1, 2, 3]), 4);
  station('大きいチェスト（向き）', '大きいチェストを、4つの向きで作る（各組の片方にりんご）。左から: 南に立って北向き（左右に並べる）/ 西から東向き（前後に並べる）/ 北から南向き / 東から西向き。', [
    ['大きい', 'チェスト4組', '向き:北,東,', '南,西'], ['北,南向き:', '左右に並べる', '東,西向き:', '前後に並べる'],
  ], (x, z) => { for (let k = 0; k < 4; k++) { put(x + k * 4, Y, z, GOLD); put(x + k * 4 + 1, Y, z, GOLD); } }, 16);
  station('頭（スカル）', '頭を、金ブロックの上（床）に。左から: プレイヤー（自分）/ ゾンビ / スケルトン / クリーパー / ウィザースケルトン。右に、壁の頭4つ（石の側面に付ける）。', [
    ['頭を置く', '左5つ:床', 'プレイヤー,', 'ゾンビ,スケルトン'], ['クリーパー,', 'ウィザー骨', '右の石4つ:', '壁に付ける'],
  ], (x, z) => { row(x, z, [0, 1, 2, 3, 4]); for (let k = 0; k < 4; k++) put(x + 6 + k, Y, z, STONE); }, 10);
  station('額縁', '額縁（普通・光る）を、金ブロックの4つの面に付けて、りんごを入れ、回す（回転0〜3）。', [
    ['額縁', '金ブロックの', '4面に付けて', 'りんごを入れる'], ['回転0〜3を', '1つずつ', '光る額縁も', ''],
  ], (x, z) => row(x, z, [0, 3]), 4);
}

const SETS = { be: setBE, blocks: setBlocks };
if (!SETS[setName]) throw new Error(`--set は be か blocks にしてください: ${setName}`);
SETS[setName]();
// スポーン地点のそばの案内の看板
sign(3, 3, ['置き場の', 'ワールド', '金ブロック=', 'ここに置く']);
sign(5, 3, ['指定がなければ', '南に立って', '北を向いて', '置く']);
sign(7, 3, ['看板は', '置き場の', '右隣にある', '']);
if (stations.length > 27) throw new Error('置き場が多すぎます（3列 x 9行 まで）');

// ---------------------------------------------------------------- Java 版のテキスト → 統合版
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'template-world-'));
const javaText = path.join(work, 'java-text');
fs.mkdirSync(javaText, { recursive: true });
for (const f of fs.readdirSync(javaTextDir)) { if (f !== 'dimensions') fs.cpSync(path.join(javaTextDir, f), path.join(javaText, f), { recursive: true }); }
const dataVersion = JSON.parse(fs.readFileSync(path.join(javaText, 'world.json'), 'utf8')).dataVersion;

const dimDir = path.join(javaText, 'dimensions', 'minecraft', 'overworld', 'chunks');
for (let cz = 0; cz < SIZE / 16; cz++) for (let cx = 0; cx < SIZE / 16; cx++) {
  const sections = [];
  for (let sy = -4; sy < 20; sy++) {
    const names = ['minecraft:air'];
    const idx = new Uint16Array(4096);
    let any = false;
    const nameIndex = new Map([['minecraft:air', 0]]);
    for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = cx * 16 + x, wy = sy * 16 + y, wz = cz * 16 + z;
      const st = wy === PLATFORM_Y ? STONE : blocks.get(`${wx},${wy},${wz}`);
      if (!st) continue;
      let n = nameIndex.get(st);
      if (n === undefined) { n = names.length; names.push(st); nameIndex.set(st, n); }
      idx[y * 256 + z * 16 + x] = n;
      any = true;
    }
    sections.push({ y: sy, blocks: any ? encodeStorage(names, idx) : { palette: { 0: 'minecraft:air' } }, biomes: { palette: { 0: 'minecraft:plains' } } });
  }
  const chunk = { chunk: [cx, cz], dataVersion, status: 'minecraft:full', inhabitedTime: 0, yPos: -4, sections };
  const be = [];
  for (const [k, nbt] of entities) {
    const [x, y, z] = k.split(',').map(Number);
    if (x >> 4 === cx && z >> 4 === cz) be.push({ pos: [x, y, z], nbt });
  }
  if (be.length) chunk.blockEntities = be;
  const rd = path.join(dimDir, `r.${cx >> 5}.${cz >> 5}`);
  fs.mkdirSync(rd, { recursive: true });
  fs.writeFileSync(path.join(rd, `c.${cx}.${cz}.json`), JSON.stringify(chunk));
}

const quiet = (fn) => { const l = console.log; console.log = () => {}; try { return fn(); } finally { console.log = l; } };
const baseCopy = path.join(work, 'bedrock-base');
fs.cpSync(bedrockBase, baseCopy, { recursive: true });
const bl = path.join(baseCopy, 'level.snbt');
let bs = fs.readFileSync(bl, 'utf8');
bs = bs.replace(/SpawnX: -?\d+,/, 'SpawnX: 1,').replace(/SpawnY: -?\d+,/, `SpawnY: ${Y},`).replace(/SpawnZ: -?\d+,/, 'SpawnZ: 1,');
fs.writeFileSync(bl, bs);
const bedrockText = path.join(work, 'bedrock-text');
const report = quiet(() => convertText(javaText, bedrockText, { to: 'bedrock', base: baseCopy, onUnmapped: 'air' }));
fs.mkdirSync(outDir, { recursive: true });
const bedrockWorld = path.join(outDir, 'bedrock-world');
fs.rmSync(bedrockWorld, { recursive: true, force: true });
quiet(() => importWorld(bedrockText, bedrockWorld, {}));
if (report.unmapped.size) console.warn(`警告: 変換できなかったブロックがあります: ${[...report.unmapped.keys()].join(', ')}`);

// ---------------------------------------------------------------- ガイド
const lines = ['# 置き場のワールドの見方', ''];
lines.push('統合版のブロックエンティティ（入れ物の中身・文字・柄など）の形を、実機から取るためのワールドです。**看板に書いてあるとおりに入れて（置いて）、エクスポートして、アップロードしてください。**', '');
lines.push(`- 足場は石の床（y=${PLATFORM_Y}）、ブロックは y=${Y}。スポーン地点は足場の上（1, ${Y}, 1）。`);
lines.push('- **金のブロック**は「ここに自分で置く」の目印です。金のブロックの上（または横）に、看板の指示のとおり置いてください。');
lines.push('- 各置き場の、**右隣（X+2, X+3）に看板**があります。看板は、南側から読めます。');
lines.push('- 全部が大変なら、上から順に、できるところまでで構いません。', '');
lines.push('| 置き場 | 座標（X, Z） | 内容 |', '|---|---|---|');
for (const s of stations) lines.push(`| ${s.title} | ${s.x}, ${s.z} | ${s.note} |`);
lines.push('');
fs.writeFileSync(path.join(outDir, 'GUIDE.md'), lines.join('\n'));
fs.rmSync(work, { recursive: true, force: true });
console.log(`作りました: ${outDir}（統合版ワールド / GUIDE.md）。置き場: ${stations.length} 件、看板: ${entities.size} 枚`);
