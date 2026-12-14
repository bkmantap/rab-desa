'use strict';
// Penghitung rumus Excel kecil untuk workbook ExcelJS yang dibuat aplikasi ini.
// Dipakai halaman web untuk menampilkan ringkasan (volume, cek spek, total) tanpa membuka Excel.
// Hanya mendukung fungsi yang dipakai mesin RAB; fungsi lain menghasilkan #NAME?.

class XErr {
  constructor(code) {
    this.code = code;
  }
  toString() {
    return this.code;
  }
}
const E = c => new XErr(c);
const isErr = v => v instanceof XErr;
const COLN = s => s.split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0);

// ---------- tokenizer ----------
function tokenize(src) {
  const t = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ' || ch === '\n') {
      i++;
      continue;
    }
    if (ch === '"') {
      let j = i + 1,
        s = '';
      for (;;) {
        if (j >= src.length) throw new Error('string tak tertutup');
        if (src[j] === '"') {
          if (src[j + 1] === '"') {
            s += '"';
            j += 2;
            continue;
          }
          break;
        }
        s += src[j++];
      }
      t.push({ k: 'str', v: s });
      i = j + 1;
      continue;
    }
    if (ch === "'") {
      let j = i + 1,
        s = '';
      for (;;) {
        if (src[j] === "'") {
          if (src[j + 1] === "'") {
            s += "'";
            j += 2;
            continue;
          }
          break;
        }
        s += src[j++];
      }
      i = j + 1;
      if (src[i] !== '!') throw new Error('nama sheet tanpa !');
      i++;
      t.push({ k: 'sheet', v: s });
      continue;
    }
    const two = src.substr(i, 2);
    if (two === '<=' || two === '>=' || two === '<>') {
      t.push({ k: 'op', v: two });
      i += 2;
      continue;
    }
    if ('+-*/^&=<>%'.includes(ch)) {
      t.push({ k: 'op', v: ch });
      i++;
      continue;
    }
    if ('(),:'.includes(ch)) {
      t.push({ k: ch });
      i++;
      continue;
    }
    const num = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i));
    if (num && !/^\d+[A-Za-z_]/.test(src.slice(i))) {
      t.push({ k: 'num', v: parseFloat(num[0]) });
      i += num[0].length;
      continue;
    }
    const id = /^[A-Za-z_$][A-Za-z0-9_.$]*/.exec(src.slice(i));
    if (id) {
      i += id[0].length;
      if (src[i] === '!') {
        t.push({ k: 'sheet', v: id[0] });
        i++;
        continue;
      }
      t.push({ k: 'id', v: id[0] });
      continue;
    }
    throw new Error('karakter tak dikenal: ' + ch);
  }
  return t;
}

// ---------- parser (Pratt) ----------
const BIN = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
function parse(src) {
  const t = tokenize(src);
  let p = 0;
  const peek = () => t[p],
    next = () => t[p++];
  const refOf = (sheet, a) => {
    const m = /^\$?([A-Z]{1,3})\$?(\d+)?$/.exec(a);
    if (!m) return null;
    return { sheet, c: COLN(m[1]), r: m[2] ? +m[2] : null };
  };
  function primary() {
    const tk = next();
    if (!tk) throw new Error('rumus terpotong');
    if (tk.k === 'num') return { t: 'v', v: tk.v };
    if (tk.k === 'str') return { t: 'v', v: tk.v };
    if (tk.k === 'op' && (tk.v === '-' || tk.v === '+')) {
      const x = unary();
      return tk.v === '-' ? { t: 'neg', x } : x;
    }
    if (tk.k === '(') {
      const x = expr(1);
      if (next().k !== ')') throw new Error('kurung tak seimbang');
      return x;
    }
    let sheet = null,
      id = tk;
    if (tk.k === 'sheet') {
      sheet = tk.v;
      id = next();
    }
    if (id.k === 'num') id = { k: 'id', v: String(id.v) }; // baris tunggal tidak dipakai
    if (id.k !== 'id') throw new Error('token tak terduga');
    if (!sheet && peek() && peek().k === '(') {
      // fungsi
      next();
      const args = [];
      if (peek().k !== ')')
        for (;;) {
          args.push(expr(1));
          const s = next();
          if (s.k === ')') break;
          if (s.k !== ',') throw new Error('argumen tak valid');
        }
      else next();
      return { t: 'fn', name: id.v.toUpperCase(), args };
    }
    const up = id.v.toUpperCase();
    if (!sheet && (up === 'TRUE' || up === 'FALSE')) return { t: 'v', v: up === 'TRUE' };
    const a = refOf(sheet, id.v);
    if (!a) return { t: 'v', v: E('#NAME?') };
    if (peek() && peek().k === ':') {
      next();
      let b = next();
      if (b.k === 'num') b = { v: String(b.v) };
      const r2 = refOf(sheet, b.v);
      return { t: 'rng', a, b: r2 };
    }
    return { t: 'ref', a };
  }
  function unary() {
    const x = primary();
    if (peek() && peek().k === 'op' && peek().v === '%') {
      next();
      return { t: 'bin', op: '/', l: x, r: { t: 'v', v: 100 } };
    }
    return x;
  }
  function expr(minP) {
    let l = unary();
    // semua operator biner Excel asosiatif kiri (2^3^2 = 64)
    for (;;) {
      const tk = peek();
      if (!tk || tk.k !== 'op' || !(tk.v in BIN)) break;
      const pr = BIN[tk.v];
      if (pr < minP) break;
      next();
      const r = expr(pr + 1);
      l = { t: 'bin', op: tk.v, l, r };
    }
    return l;
  }
  const out = expr(1);
  if (p < t.length) throw new Error('sisa token');
  return out;
}

// ---------- evaluator ----------
function makeEvaluator(wb) {
  const memo = new Map(),
    ast = new Map(),
    sheets = {};
  wb.eachSheet(ws => {
    sheets[ws.name] = ws;
  });
  const key = (s, r, c) => s + '!' + r + ':' + c;
  function cellValue(sheet, r, c) {
    const ws = sheets[sheet];
    if (!ws) return E('#REF!');
    const k = key(sheet, r, c);
    if (memo.has(k)) {
      const m = memo.get(k);
      if (m === memo) return E('#CIRC!');
      return m;
    }
    const row = ws.findRow(r);
    const cell = row && row.findCell(c);
    let v = null;
    if (cell && !(cell.isMerged && cell.master !== cell)) {
      const raw = cell.value;
      if (raw && typeof raw === 'object' && !(raw instanceof Date)) {
        if (raw.formula !== undefined || raw.sharedFormula !== undefined) {
          const f = raw.formula;
          memo.set(k, memo);
          try {
            if (!ast.has(f)) ast.set(f, parse(f));
            v = ev(ast.get(f), sheet);
          } catch (e) {
            v = isErr(e) ? e : E('#ERR!');
          }
          if (v && v.t === 'range') v = rangeVals(v)[0]; // rumus sel yang menghasilkan rentang
        } else if (raw.richText) v = raw.richText.map(x => x.text).join('');
        else if (raw.text !== undefined) v = raw.text;
        else v = null;
      } else v = raw === undefined ? null : raw;
    }
    memo.set(k, v);
    return v;
  }
  function rangeVals(R) {
    const ws = sheets[R.sheet];
    const out = [];
    if (!ws) return out;
    const r1 = R.a.r || 1,
      r2 = R.b.r || ws.rowCount;
    for (let r = r1; r <= r2; r++) for (let c = R.a.c; c <= R.b.c; c++) out.push(cellValue(R.sheet, r, c));
    return out;
  }
  const num = v => {
    if (isErr(v)) throw v;
    if (v === null || v === '') return 0;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'number') return v;
    const n = Number(String(v).trim());
    if (String(v).trim() === '' || isNaN(n)) throw E('#VALUE!');
    return n;
  };
  const str = v => {
    if (isErr(v)) throw v;
    if (v === null) return '';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') return String(+v.toPrecision(15));
    return String(v);
  };
  const bool = v => {
    if (isErr(v)) throw v;
    if (typeof v === 'string') {
      const u = v.toUpperCase();
      if (u === 'TRUE') return true;
      if (u === 'FALSE') return false;
      throw E('#VALUE!');
    }
    return !!num(v);
  };
  const scalar = v => (v && v.t === 'range' ? (rangeVals(v)[0] ?? null) : v);
  const flat = args => {
    const out = [];
    for (const a of args) {
      if (a && a.t === 'range') for (const x of rangeVals(a)) out.push({ v: x, fromRange: true });
      else out.push({ v: a, fromRange: false });
    }
    return out;
  };
  const roundHalfAway = (x, d) => {
    const m = Math.pow(10, d);
    const y = Math.abs(x) * m;
    const r = Math.round(+y.toPrecision(15));
    return (Math.sign(x) * r) / m;
  };
  const cmp = (a, b) => {
    if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    const ta = typeof a,
      tb = typeof b;
    const rank = x => (x === 'number' ? 0 : x === 'string' ? 1 : 2);
    if (ta !== tb) return rank(ta) - rank(tb);
    if (ta === 'string') {
      const A = a.toLowerCase(),
        B = b.toLowerCase();
      return A < B ? -1 : A > B ? 1 : 0;
    }
    return a < b ? -1 : a > b ? 1 : 0;
  };
  const fixed = (n, d, noComma) => {
    const s = roundHalfAway(n, d).toFixed(Math.max(0, d));
    if (noComma) return s;
    const [i, f] = s.split('.');
    return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
  };
  const FN = {
    IF: (a, lazy) => {
      const c = bool(scalar(lazy(0)));
      return c ? (a.length > 1 ? lazy(1) : true) : a.length > 2 ? lazy(2) : false;
    },
    IFERROR: (a, lazy) => {
      try {
        const v = scalar(lazy(0));
        if (isErr(v)) return lazy(1);
        return v;
      } catch (e) {
        if (isErr(e)) return lazy(1);
        throw e;
      }
    },
    AND: (a, lazy) => {
      let r = true;
      for (const x of flat(a.map((_, i) => lazy(i)))) {
        if (x.fromRange && (x.v === null || typeof x.v === 'string')) continue;
        if (!bool(x.v)) r = false;
      }
      return r;
    },
    OR: (a, lazy) => {
      let r = false;
      for (const x of flat(a.map((_, i) => lazy(i)))) {
        if (x.fromRange && (x.v === null || typeof x.v === 'string')) continue;
        if (bool(x.v)) r = true;
      }
      return r;
    },
    NOT: v => !bool(scalar(v[0])),
    SUM: v =>
      flat(v).reduce((s, x) => {
        if (isErr(x.v)) throw x.v;
        if (x.fromRange) return typeof x.v === 'number' ? s + x.v : s;
        return s + num(x.v);
      }, 0),
    PRODUCT: v => {
      let p = 1,
        any = false;
      for (const x of flat(v)) {
        if (isErr(x.v)) throw x.v;
        if (x.fromRange && typeof x.v !== 'number') continue;
        p *= num(x.v);
        any = true;
      }
      return any ? p : 0;
    },
    COUNT: v => flat(v).filter(x => typeof x.v === 'number').length,
    MIN: v => {
      const n = flat(v)
        .filter(x => !x.fromRange || typeof x.v === 'number')
        .map(x => num(x.v));
      return n.length ? Math.min(...n) : 0;
    },
    MAX: v => {
      const n = flat(v)
        .filter(x => !x.fromRange || typeof x.v === 'number')
        .map(x => num(x.v));
      return n.length ? Math.max(...n) : 0;
    },
    N: v => {
      const x = scalar(v[0]);
      if (isErr(x)) throw x;
      return typeof x === 'number' ? x : typeof x === 'boolean' ? +x : 0;
    },
    ROUND: v => roundHalfAway(num(scalar(v[0])), num(scalar(v[1]))),
    ROUNDUP: v => {
      const x = num(scalar(v[0])),
        d = num(scalar(v[1])),
        m = Math.pow(10, d);
      const y = +(Math.abs(x) * m).toPrecision(15);
      return (Math.sign(x) * Math.ceil(y)) / m;
    },
    ROUNDDOWN: v => {
      const x = num(scalar(v[0])),
        d = num(scalar(v[1])),
        m = Math.pow(10, d);
      const y = +(Math.abs(x) * m).toPrecision(15);
      return (Math.sign(x) * Math.floor(y)) / m;
    },
    INT: v => Math.floor(num(scalar(v[0]))),
    MOD: v => {
      const a = num(scalar(v[0])),
        b = num(scalar(v[1]));
      if (b === 0) throw E('#DIV/0!');
      return a - b * Math.floor(a / b);
    },
    ABS: v => Math.abs(num(scalar(v[0]))),
    SQRT: v => {
      const x = num(scalar(v[0]));
      if (x < 0) throw E('#NUM!');
      return Math.sqrt(x);
    },
    PI: () => Math.PI,
    FIXED: v => fixed(num(scalar(v[0])), v.length > 1 ? num(scalar(v[1])) : 2, v.length > 2 ? bool(scalar(v[2])) : false),
    UPPER: v => str(scalar(v[0])).toUpperCase(),
    TRIM: v => str(scalar(v[0])).replace(/ +/g, ' ').trim(),
    LEFT: v => str(scalar(v[0])).slice(0, v.length > 1 ? num(scalar(v[1])) : 1),
    RIGHT: v => {
      const s = str(scalar(v[0])),
        n = v.length > 1 ? num(scalar(v[1])) : 1;
      return n ? s.slice(-n) : '';
    },
    MID: v => {
      const s = str(scalar(v[0]));
      const st = num(scalar(v[1]));
      return s.substr(st - 1, num(scalar(v[2])));
    },
    FIND: v => {
      const i = str(scalar(v[1])).indexOf(str(scalar(v[0])), (v.length > 2 ? num(scalar(v[2])) : 1) - 1);
      if (i < 0) throw E('#VALUE!');
      return i + 1;
    },
    VALUE: v => {
      const x = scalar(v[0]);
      if (typeof x === 'number') return x;
      const n = Number(str(x).trim());
      if (isNaN(n)) throw E('#VALUE!');
      return n;
    },
    CHAR: v => String.fromCharCode(num(scalar(v[0]))),
    CHOOSE: (a, lazy) => {
      const i = Math.floor(num(scalar(lazy(0))));
      if (i < 1 || i >= a.length) throw E('#VALUE!');
      return lazy(i);
    },
    INDEX: v => {
      const R = v[0];
      if (!R || R.t !== 'range') throw E('#REF!');
      const rr = num(scalar(v[1])),
        cc = v.length > 2 ? num(scalar(v[2])) : 1;
      const w = R.b.c - R.a.c + 1;
      const r0 = R.a.r || 1;
      const ncol = w === 1 ? 1 : w;
      const r = w === 1 || v.length > 2 ? rr : 1,
        c = w === 1 ? 1 : v.length > 2 ? cc : rr;
      if (r < 1 || c < 1 || c > ncol) throw E('#REF!');
      return cellValue(R.sheet, r0 + r - 1, R.a.c + c - 1);
    },
    MATCH: v => {
      const x = scalar(v[0]);
      const vals = rangeVals(v[1]);
      const tipe = v.length > 2 ? num(scalar(v[2])) : 1;
      if (tipe === 1 && typeof x === 'number') {
        // pencocokan terdekat (terbesar yang <= x), data terurut naik
        let hit = -1;
        for (let i = 0; i < vals.length; i++) if (typeof vals[i] === 'number' && vals[i] <= x) hit = i;
        if (hit >= 0) return hit + 1;
        throw E('#N/A');
      }
      for (let i = 0; i < vals.length; i++) if (vals[i] !== null && cmp(vals[i], x) === 0) return i + 1;
      throw E('#N/A');
    },
    HYPERLINK: v => scalar(v.length > 1 ? v[1] : v[0]),
  };
  const LAZY = new Set(['IF', 'IFERROR', 'AND', 'OR', 'CHOOSE']);
  function ev(n, sheet) {
    switch (n.t) {
      case 'v':
        return n.v;
      case 'ref':
        return cellValue(n.a.sheet || sheet, n.a.r, n.a.c);
      case 'rng':
        return { t: 'range', sheet: n.a.sheet || sheet, a: n.a, b: n.b };
      case 'neg':
        return -num(scalar(ev(n.x, sheet)));
      case 'bin': {
        const l = scalar(ev(n.l, sheet)),
          r = scalar(ev(n.r, sheet));
        if (isErr(l)) return l;
        if (isErr(r)) return r;
        switch (n.op) {
          case '+':
            return num(l) + num(r);
          case '-':
            return num(l) - num(r);
          case '*':
            return num(l) * num(r);
          case '/': {
            const d = num(r);
            if (d === 0) throw E('#DIV/0!');
            return num(l) / d;
          }
          case '^':
            return Math.pow(num(l), num(r));
          case '&':
            return str(l) + str(r);
          case '=':
            return cmp(l, r) === 0;
          case '<>':
            return cmp(l, r) !== 0;
          case '<':
            return cmp(l, r) < 0;
          case '>':
            return cmp(l, r) > 0;
          case '<=':
            return cmp(l, r) <= 0;
          case '>=':
            return cmp(l, r) >= 0;
        }
        throw E('#VALUE!');
      }
      case 'fn': {
        const f = FN[n.name];
        if (!f) return E('#NAME?');
        try {
          if (LAZY.has(n.name)) return f(n.args, i => ev(n.args[i], sheet));
          return f(n.args.map(a => ev(a, sheet)));
        } catch (e) {
          if (isErr(e)) return e;
          throw e;
        }
      }
    }
    return E('#VALUE!');
  }
  const wrap = f => {
    try {
      const v = f();
      return v;
    } catch (e) {
      if (isErr(e)) return e;
      throw e;
    }
  };
  return {
    // nilai sel, misalnya get("RAB!J20") atau get("'Backup Volume'!C40")
    get(addr) {
      const m = /^(?:'((?:[^']|'')+)'|([^!]+))!\$?([A-Z]+)\$?(\d+)$/.exec(addr);
      if (!m) throw new Error('alamat tak valid: ' + addr);
      return wrap(() => cellValue((m[1] || m[2]).replace(/''/g, "'"), +m[4], COLN(m[3])));
    },
    reset() {
      memo.clear();
    },
  };
}
module.exports = { makeEvaluator, parse, isErr };
