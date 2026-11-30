const fs = require("fs");
const vm = require("vm");

const FILE = "politics_data.js";
const DATE = process.env.QDATE || "20261020"; // YYYYMMDD
const OUT = process.env.QOUT || "F:/wokebuddy创造/2026-07-29-19-58-13/政治每日抽考/每日抽考_2026-10-20.md";

// 1) load source
const src = fs.readFileSync(FILE, "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const P = sandbox.window.POLITICS;

if (!P || !P.mcqPool) {
  console.error("NO_POLITICS");
  process.exit(2);
}

const pool = P.mcqPool;
const singles = pool.filter(q => q.type !== "multi");
console.error("mcqPool total:", pool.length, "single:", singles.length);

// fingerprint dedup (some sets may repeat a stem)
const seen = new Set();
const uniq = singles.filter(q => {
  const fp = (q.q || q.question || "") + "|" + (q.options ? q.options.join("|") : "");
  if (seen.has(fp)) return false;
  seen.add(fp);
  return true;
});
console.error("unique single:", uniq.length);

// ---- deterministic sampler (mulberry32) ----
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seed = parseInt(DATE, 10);
const rng = mulberry32(seed);

function draw(arr, n) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

// 20 single-choice questions (A/B/C/D)
const chosen = draw(uniq, 20);

function clean(s) {
  if (!s) return "";
  return String(s).replace(/^[\s:：]+/, "").trim();
}
function letterOf(i) { return String.fromCharCode(65 + i); }
function qtext(q) { return (q.q || q.question || q.stem || q.title || "").toString().trim(); }
function normOpts(opts) {
  if (!opts) return [];
  return opts.map((o, i) => {
    const s = String(o).trim();
    if (/^[A-Fa-f][\.\、\s]/.test(s)) return s;
    return letterOf(i) + ". " + s;
  });
}

// ---- build markdown ----
let md = "";
const today = "2026-10-20";
md += `# 政治选择题每日抽考（${today}）\n\n`;
md += `> **【卷首说明】** 本卷共 **20 道单选题**（每题 4 个选项，A/B/C/D），满分 100 分（每题 5 分）。\n`;
md += `> 题源：工作区 \`督学工作台/politics_data.js\` 的 \`window.POLITICS.mcqPool\`（共 347 题，去重后 ${uniq.length} 道单选）。\n`;
md += `> 覆盖：毛泽东思想、邓小平理论、"三个代表"重要思想、科学发展观、习近平新时代中国特色社会主义思想（含时政/中国式现代化/总体国家安全观等），每日跨题随机抽取，保证新鲜感。\n`;
md += `> **答题要求**：先凭记忆独立作答，全部做完后再翻到文末【答案与解析】核对打分。\n\n`;

md += `## 一、选择题（先自测，再对答案）\n\n`;
chosen.forEach((q, i) => {
  const no = i + 1;
  md += `**${no}.** ${qtext(q)}\n`;
  const opts = normOpts(q.options);
  opts.forEach(o => { md += `- ${o}\n`; });
  md += `\n`;
});

md += `## 二、答案与解析\n\n`;
chosen.forEach((q, i) => {
  const no = i + 1;
  const ansStr = String(q.answer || "").trim();
  md += `**${no}.** 【答案】 **${ansStr}**\n`;
  md += `\n*题干*：${qtext(q)}\n`;

  const opts = normOpts(q.options);
  const optExp = q.opt_exp || q.optExp;
  let hasOptExp = false;
  if (Array.isArray(optExp) && optExp.length) {
    opts.forEach((o, idx) => {
      const exp = optExp[idx];
      if (exp) {
        hasOptExp = true;
        const letter = letterOf(idx);
        const correct = ansStr.includes(letter);
        md += `- ${o} —— ${correct ? "✅ 正确项。" : "❌ 干扰项。"} ${clean(exp)}\n`;
      }
    });
  }
  if (!hasOptExp) {
    const ex = q.explain || q.parse || "";
    md += `\n_解析_：${ex ? clean(ex) : "（源题库未提供解析，按答案选 " + ansStr + "）"}\n`;
  }

  const kp = q.kp || q.kp_tip || q.tip;
  if (kp) md += `\n💡 考点：${clean(kp)}\n`;
  md += `\n---\n\n`;
});

// scoring helper at the very end
md += `## 三、打分表\n\n`;
md += `| 题号 | 你的答案 | 正确答案 | 得分 |\n`;
md += `| --- | --- | --- | --- |\n`;
chosen.forEach((q, i) => {
  md += `| ${i + 1} |  | ${String(q.answer || "").trim()} |  |\n`;
});
md += `\n> 每题 5 分，答对题数 × 5 = 总分。建议错题回看对应考点（上方💡）并加入错题本。\n`;

fs.writeFileSync(OUT, md, "utf8");
console.error("WROTE", OUT, "bytes=", md.length);
console.error("chosen:", chosen.map((q, i) => `${i + 1}:${String(q.answer || "").trim()}`).join(" "));
