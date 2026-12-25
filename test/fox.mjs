// 野狐: 链接识别 / 贴目换算 / 重复属性清理 —— 都不碰网络
import { detect, foxKomi, dedupeRootProp } from "../src/golinktosgf.js";

let pass = 0, fail = 0;
const ok = (name, cond) => (cond ? (pass++, console.log("  ✓ " + name))
                                 : (fail++, console.log("  ✗ " + name)));
const eq = (name, got, want) =>
  ok(`${name} (得到 ${JSON.stringify(got)})`, JSON.stringify(got) === JSON.stringify(want));

console.log("野狐链接识别");
const share = "https://h5.foxwq.com/yehunewshare/?chessid=1798120028030022317&title=&desc=x" +
              "&catelog=1&boardsize=19&uid=10000000&report=0";
eq("分享链接", detect(share), { source: "fox", kind: "chess", id: "1798120028030022317" });
eq("chessid 在末尾", detect("https://h5.foxwq.com/yehushare/?uid=1&chessid=123456"),
   { source: "fox", kind: "chess", id: "123456" });
ok("别的 foxwq 页面不误判", (() => {
  try { detect("https://h5.foxwq.com/yehuinvite/openapp.html?gamedata=1"); return false; }
  catch { return true; }
})());

console.log("贴目换算 (照搬野狐 getManualRule)");
eq("中国规则无让子 -> 7.5", foxKomi("Chinese", 0), 7.5);
eq("日本规则无让子 -> 6.5", foxKomi("Japanese", 0), 6.5);
eq("规则缺失 -> 6.5", foxKomi("", 0), 6.5);
eq("让子棋 -> 0", foxKomi("Chinese", 4), 0);

console.log("根节点重复属性清理");
eq("两个 AP 只留第一个",
   dedupeRootProp("(;GM[1]AP[GNU Go:3.8]RE[B+R]AP[foxwq];B[pd])", "AP"),
   "(;GM[1]AP[GNU Go:3.8]RE[B+R];B[pd])");
eq("正文里的同名内容不受影响",
   dedupeRootProp("(;AP[a]AP[b];B[pd]C[AP[x]])", "AP"),
   "(;AP[a];B[pd]C[AP[x]])");
eq("只有一个时原样返回",
   dedupeRootProp("(;GM[1]AP[foxwq];B[pd])", "AP"),
   "(;GM[1]AP[foxwq];B[pd])");

console.log(`\n${pass} 通过, ${fail} 失败`);
process.exit(fail ? 1 : 0);
