#!/usr/bin/env node
/**
 * golinktosgf CLI — 链接 -> SGF 文件
 *
 *   golinktosgf <链接或id> [-o 输出.sgf] [--stdout] [--json]
 *
 * 需要 Node 18+ (用到内置 fetch / WebSocket / crypto.subtle)。
 */
import { writeFileSync } from "node:fs";
import { fetchGame, suggestFilename, detect } from "../src/golinktosgf.js";

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const target = argv.find((a) => !a.startsWith("-") && argv[argv.indexOf(a) - 1] !== "-o");

if (!target || flag("-h") || flag("--help")) {
  console.log(`golinktosgf — 把围棋直播/对局链接转成 SGF

用法:
  golinktosgf <链接或id> [选项]

选项:
  -o <文件>    写入指定文件 (默认按对局信息自动命名)
  --stdout     SGF 打到标准输出, 不写文件
  --json       输出对局元信息 JSON, 不写 SGF
  --json-full  一次输出 {meta, sgf, moves} JSON (供其他程序调用, 只抓一次网络)
  --no-defaults 棋谱没写规则/贴目时不补默认值 (默认会补 中国规则 + 贴 7.5 目)
  -h, --help   显示本帮助

支持:
  弈客围棋   home.yikeweiqi.com/mobile.html#/new-online-game/<id>
                                          #/online-game/<id>      (旧版路由)
                                          #/history-game/<id>     (历史对局)
                                          #/golive/room/<id>/0/0  (直播室)
                                          #/sgf/detail?id=<id>    (棋谱库)
  星阵围棋   m.19x19.com/app/dark/zh/sgf/<id>
  野狐围棋   h5.foxwq.com/yehunewshare/?chessid=<id>
  新博对弈   weiqi.xinboduiyi.com/golive/index.html?gamekey=<key>

示例:
  golinktosgf "https://home.yikeweiqi.com/mobile.html#/new-online-game/80246918"
  golinktosgf "https://h5.foxwq.com/yehunewshare/?chessid=1798120028030022317" -o game.sgf
  golinktosgf "https://weiqi.xinboduiyi.com/golive/index.html?gamekey=Local-...-50572" --stdout`);
  process.exit(target ? 0 : 1);
}

try {
  if (flag("--json") && flag("--dry")) {
    console.log(JSON.stringify(detect(target), null, 2));
    process.exit(0);
  }
  const { sgf, meta, moves } = await fetchGame(target, { defaults: !flag("--no-defaults") });

  if (flag("--json-full")) {
    // 给其他语言当取谱后端用: meta 与 sgf 一起给出, 避免为两样东西抓两次
    console.log(JSON.stringify({ meta, sgf, moves }));
    process.exit(0);
  }
  if (flag("--json")) {
    console.log(JSON.stringify(meta, null, 2));
    process.exit(0);
  }

  const summary = `${meta.black}${meta.blackRank ? " " + meta.blackRank : ""} vs `
    + `${meta.white}${meta.whiteRank ? " " + meta.whiteRank : ""} — `
    + `${moves.length}手, ${meta.resultText || meta.result || "棋谱未记录结果"}`
    + `${meta.date ? ", " + meta.date.slice(0, 10) : ""}`;
  console.error(summary);
  if (meta.handsMismatch) {
    console.error(`  ! 接口报 ${meta.handsMismatch} 手, 解析出 ${moves.length} 手`);
  }
  if (meta.defaultsApplied?.length) {
    const what = meta.defaultsApplied
      .map((k) => (k === "RU" ? "规则=中国规则" : "贴目=7.5 目")).join(" 与 ");
    console.error(`  ! 棋谱未写明 ${what}, 已按默认值填入 (不想要: --no-defaults)`);
  }

  if (flag("--stdout")) {
    process.stdout.write(sgf);
  } else {
    const out = opt("-o") || suggestFilename(meta);
    writeFileSync(out, sgf, "utf8");
    console.error(`已写入 ${out}`);
  }
} catch (e) {
  console.error("错误: " + e.message);
  process.exit(1);
}
