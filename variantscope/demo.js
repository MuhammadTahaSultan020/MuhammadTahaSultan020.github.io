/* VariantScope live demo: fully client-side inference.
   ESM2-8M (quantized ONNX) + LightGBM classifier (ONNX), identical
   +/-100aa window and feature construction to training
   (src/esm_features.py, src/features.py, src/train_phase2.py).
   No variant data leaves the browser; the only network calls are
   model files from this site and, for genes outside the bundled set,
   a UniProt sequence lookup by gene symbol. */
"use strict";
const AA_ORDER = "ARNDCQEGHILKMFPSTWYV";
const AA3 = {Ala:"A",Arg:"R",Asn:"N",Asp:"D",Cys:"C",Gln:"Q",Glu:"E",Gly:"G",His:"H",Ile:"I",Leu:"L",Lys:"K",Met:"M",Phe:"F",Pro:"P",Ser:"S",Thr:"T",Trp:"W",Tyr:"Y",Val:"V"};
const BLOSUM = [[4, -1, -2, -2, 0, -1, -1, 0, -2, -1, -1, -1, -1, -2, -1, 1, 0, -3, -2, 0], [-1, 5, 0, -2, -3, 1, 0, -2, 0, -3, -2, 2, -1, -3, -2, -1, -1, -3, -2, -3], [-2, 0, 6, 1, -3, 0, 0, 0, 1, -3, -3, 0, -2, -3, -2, 1, 0, -4, -2, -3], [-2, -2, 1, 6, -3, 0, 2, -1, -1, -3, -4, -1, -3, -3, -1, 0, -1, -4, -3, -3], [0, -3, -3, -3, 9, -3, -4, -3, -3, -1, -1, -3, -1, -2, -3, -1, -1, -2, -2, -1], [-1, 1, 0, 0, -3, 5, 2, -2, 0, -3, -2, 1, 0, -3, -1, 0, -1, -2, -1, -2], [-1, 0, 0, 2, -4, 2, 5, -2, 0, -3, -3, 1, -2, -3, -1, 0, -1, -3, -2, -2], [0, -2, 0, -1, -3, -2, -2, 6, -2, -4, -4, -2, -3, -3, -2, 0, -2, -2, -3, -3], [-2, 0, 1, -1, -3, 0, 0, -2, 8, -3, -3, -1, -2, -1, -2, -1, -2, -2, 2, -3], [-1, -3, -3, -3, -1, -3, -3, -4, -3, 4, 2, -3, 1, 0, -3, -2, -1, -3, -1, 3], [-1, -2, -3, -4, -1, -2, -3, -4, -3, 2, 4, -2, 2, 0, -3, -2, -1, -2, -1, 1], [-1, 2, 0, -1, -3, 1, 1, -2, -1, -3, -2, 5, -1, -3, -1, 0, -1, -3, -2, -2], [-1, -1, -2, -3, -1, 0, -2, -3, -2, 1, 2, -1, 5, 0, -2, -1, -1, -1, -1, 1], [-2, -3, -3, -3, -2, -3, -3, -3, -1, 0, 0, -3, 0, 6, -4, -2, -2, 1, 3, -1], [-1, -2, -2, -1, -3, -1, -1, -2, -2, -3, -3, -1, -2, -4, 7, -1, -1, -4, -3, -2], [1, -1, 1, 0, -1, 0, 0, 0, -1, -2, -2, 0, -1, -2, -1, 4, 1, -3, -2, -2], [0, -1, 0, -1, -1, -1, -1, -2, -2, -1, -1, -1, -1, -2, -1, 1, 5, -2, -2, 0], [-3, -3, -4, -4, -2, -2, -3, -2, -2, -3, -2, -3, -1, 1, -4, -3, -2, 11, 2, -3], [-2, -2, -2, -3, -2, -1, -2, -3, 2, -1, -1, -2, -1, 3, -3, -2, -2, 2, 7, -1], [0, -3, -3, -3, -1, -2, -2, -3, -3, 3, 1, -2, 1, -1, -2, -2, 0, -3, -1, 4]];
const GRANTHAM = [[0, 112, 111, 126, 195, 113, 125, 60, 86, 94, 96, 106, 84, 113, 27, 99, 58, 148, 112, 64], [112, 0, 86, 96, 180, 43, 54, 125, 29, 97, 102, 26, 91, 97, 103, 110, 71, 101, 77, 96], [111, 86, 0, 23, 139, 46, 42, 80, 68, 149, 153, 94, 142, 158, 91, 46, 65, 174, 143, 133], [126, 96, 23, 0, 154, 61, 45, 94, 81, 168, 172, 101, 160, 177, 108, 65, 85, 181, 160, 152], [195, 180, 139, 154, 0, 154, 149, 159, 174, 198, 198, 202, 196, 205, 169, 112, 149, 215, 194, 194], [113, 43, 46, 61, 154, 0, 29, 87, 24, 109, 113, 53, 101, 116, 76, 68, 42, 130, 99, 96], [125, 54, 42, 45, 149, 29, 0, 98, 40, 134, 138, 56, 126, 140, 93, 80, 65, 152, 122, 121], [60, 125, 80, 94, 159, 87, 98, 0, 98, 135, 138, 127, 127, 153, 42, 56, 59, 184, 147, 109], [86, 29, 68, 81, 174, 24, 40, 98, 0, 94, 99, 32, 87, 100, 77, 89, 47, 115, 83, 84], [94, 97, 149, 168, 198, 109, 134, 135, 94, 0, 5, 102, 10, 21, 95, 142, 89, 61, 33, 29], [96, 102, 153, 172, 198, 113, 138, 138, 99, 5, 0, 107, 15, 22, 98, 145, 92, 61, 36, 32], [106, 26, 94, 101, 202, 53, 56, 127, 32, 102, 107, 0, 95, 102, 103, 121, 78, 110, 85, 97], [84, 91, 142, 160, 196, 101, 126, 127, 87, 10, 15, 95, 0, 28, 87, 135, 81, 67, 36, 21], [113, 97, 158, 177, 205, 116, 140, 153, 100, 21, 22, 102, 28, 0, 114, 155, 103, 40, 22, 50], [27, 103, 91, 108, 169, 76, 93, 42, 77, 95, 98, 103, 87, 114, 0, 74, 38, 147, 110, 68], [99, 110, 46, 65, 112, 68, 80, 56, 89, 142, 145, 121, 135, 155, 74, 0, 58, 177, 144, 124], [58, 71, 65, 85, 149, 42, 65, 59, 47, 89, 92, 78, 81, 103, 38, 58, 0, 128, 92, 69], [148, 101, 174, 181, 215, 130, 152, 184, 115, 61, 61, 110, 67, 40, 147, 177, 128, 0, 37, 88], [112, 77, 143, 160, 194, 99, 122, 147, 83, 33, 36, 85, 36, 22, 110, 144, 92, 37, 0, 55], [64, 96, 133, 152, 194, 96, 121, 109, 84, 29, 32, 97, 21, 50, 68, 124, 69, 88, 55, 0]];
const PROPS = {"A": [1.8, 88.6, 0.0, 8.1], "R": [-4.5, 173.4, 1.0, 10.5], "N": [-3.5, 114.1, 0.0, 11.6], "D": [-3.5, 111.1, -1.0, 13.0], "C": [2.5, 108.5, 0.0, 5.5], "Q": [-3.5, 143.8, 0.0, 10.5], "E": [-3.5, 138.4, -1.0, 12.3], "G": [-0.4, 60.1, 0.0, 9.0], "H": [-3.2, 153.2, 0.1, 10.4], "I": [4.5, 166.7, 0.0, 5.2], "L": [3.8, 166.7, 0.0, 4.9], "K": [-3.9, 168.6, 1.0, 11.3], "M": [1.9, 162.9, 0.0, 5.7], "F": [2.8, 189.9, 0.0, 5.2], "P": [-1.6, 112.7, 0.0, 8.0], "S": [-0.8, 89.0, 0.0, 9.2], "T": [-0.7, 116.1, 0.0, 8.6], "W": [-0.9, 227.8, 0.0, 5.4], "Y": [-1.3, 193.6, 0.0, 6.2], "V": [4.2, 140.0, 0.0, 5.9]}; /* hydrophobicity, volume, charge, polarity */
const VOCAB = {"<cls>":0,"<pad>":1,"<eos>":2,"<unk>":3,L:4,A:5,G:6,V:7,S:8,E:9,R:10,T:11,I:12,D:13,P:14,K:15,Q:16,N:17,F:18,Y:19,M:20,H:21,W:22,C:23,X:24,B:25,U:26,Z:27,O:28};
const PLATT_A = 0.8664, PLATT_B = 0.1633;
const WINDOW = 100;

let esmSession = null, clfSession = null, geneDb = null, loading = null;
let trainingGenes = null, trainingGenesPromise = null;

function phase1Features(wt, mut, position) {
  const wi = AA_ORDER.indexOf(wt), mi = AA_ORDER.indexOf(mut);
  const f = [BLOSUM[wi][mi], GRANTHAM[wi][mi]];
  for (let i = 0; i < 4; i++) {
    const d = PROPS[mut][i] - PROPS[wt][i];
    f.push(d, Math.abs(d));
  }
  const wc = PROPS[wt][2], mc = PROPS[mut][2];
  f.push(((wc === 0) !== (mc === 0) || Math.sign(wc) !== Math.sign(mc)) ? 1 : 0);
  f.push(wt === "G" ? 1 : 0, wt === "P" ? 1 : 0, mut === "P" ? 1 : 0,
         (wt === "C" || mut === "C") ? 1 : 0);
  f.push(Math.log1p(position));
  /* one-hot wt/mut interleaved exactly as features.py column order */
  for (const aa of AA_ORDER) { f.push(wt === aa ? 1 : 0, mut === aa ? 1 : 0); }
  return f;
}

const MISSENSE_EXAMPLES = { CFTR: "G551D", HBB: "E7V", PAH: "R408W", TP53: "R248Q", KRAS: "G12D", BRCA1: "C61G" };

function missenseOnlyError(gene, kind, detail) {
  const g = (gene || "").trim().toUpperCase();
  const ex = MISSENSE_EXAMPLES[g];
  return "That is " + kind + ", not a missense change. " + detail +
    " VariantScope scores missense changes only, where one amino acid is replaced by another, so it cannot score this one." +
    (ex ? " Try a missense change in " + g + " instead, for example " + g + " " + ex + "."
        : " Try a missense change instead, for example TP53 R248Q.");
}

function nonMissenseError(gene, text) {
  const raw = text.trim().replace(/\s+/g, "");
  const t = raw.replace(/^p\./i, "");
  const low = t.toLowerCase();
  if (/^c\./i.test(raw) || /^n\./i.test(raw))
    return missenseOnlyError(gene, "DNA (c.) notation, often used for splice or coding changes",
      "The protein effect needs to be worked out first.");
  if (low.includes("delins"))
    return missenseOnlyError(gene, "a deletion-insertion (delins)",
      "Part of the protein is removed and replaced with a different sequence.");
  if (low.includes("del"))
    return missenseOnlyError(gene, "a deletion",
      "An amino acid is removed from the protein rather than replaced.");
  if (low.includes("ins"))
    return missenseOnlyError(gene, "an insertion",
      "Extra amino acids are added to the protein.");
  if (low.includes("dup"))
    return missenseOnlyError(gene, "a duplication",
      "Part of the protein sequence is repeated.");
  if (low.includes("fs"))
    return missenseOnlyError(gene, "a frameshift",
      "The reading frame shifts and the rest of the protein changes.");
  if (low.includes("ter") || t.includes("*"))
    return missenseOnlyError(gene, "a nonsense (stop) change",
      "It creates a stop signal and cuts the protein short.");
  if (t.includes("="))
    return missenseOnlyError(gene, "a synonymous change",
      "The amino acid stays the same, so there is no substitution to score.");
  if (low.includes("ext"))
    return missenseOnlyError(gene, "a stop-loss extension",
      "The protein runs past its normal stop signal.");
  return null;
}

function parseChange(text) {
  const t = text.trim().replace(/\s+/g, "").replace(/^p\./i, "");
  let m = t.match(/^([A-Za-z]{3})(\d+)([A-Za-z]{3})$/);
  if (m) {
    const cap = x => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase();
    const wt3 = cap(m[1]), mut3 = cap(m[3]);
    if (!AA3[wt3] || !AA3[mut3]) {
      const bad = !AA3[wt3] ? wt3 : mut3;
      throw new Error("Unsupported amino acid \"" + bad + "\". Use one of the 20 standard amino acids, for example p.Arg248Gln or R248Q. Codes such as Ter, Sec, Pyl, Xaa, Asx and Glx are not scored.");
    }
    return { wt: AA3[wt3], position: +m[2], mut: AA3[mut3] };
  }
  m = t.match(/^([A-Za-z])(\d+)([A-Za-z])$/);
  if (m) {
    const wt = m[1].toUpperCase(), mut = m[3].toUpperCase();
    if (!AA_ORDER.includes(wt) || !AA_ORDER.includes(mut)) {
      const bad = !AA_ORDER.includes(wt) ? wt : mut;
      throw new Error("Unsupported amino acid \"" + bad + "\". Use one of the 20 standard amino acid letters (" + AA_ORDER + "). Letters such as X, B, Z, U, O and J are not scored.");
    }
    return { wt, position: +m[2], mut };
  }
  return null;
}

async function loadTrainingGenes() {
  if (trainingGenes) return trainingGenes;
  if (!trainingGenesPromise) {
    trainingGenesPromise = fetch("/variantscope/training_genes.json")
      .then(res => { if (!res.ok) throw new Error("training gene list unavailable"); return res.json(); })
      .then(list => { trainingGenes = new Set(list); return trainingGenes; })
      .catch(() => null);
  }
  return trainingGenesPromise;
}

async function fetchWithProgress(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not download " + url.split("/").pop());
  const total = +res.headers.get("Content-Length") || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    onProgress(got / total);
  }
  const buf = new Uint8Array(got); let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.length; }
  return buf;
}

async function loadModels(status) {
  if (esmSession && clfSession) return;
  if (loading) return loading;
  loading = (async () => {
    status("Loading ONNX Runtime…");
    if (!window.ort) {
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js";
        s.onload = resolve; s.onerror = () => reject(new Error("Could not load ONNX Runtime from CDN."));
        document.head.appendChild(s);
      });
    }
    ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
    ort.env.wasm.numThreads = 1;
    const esmBuf = await fetchWithProgress("/variantscope/esm2-8m.onnx",
      p => status("Downloading ESM2 model… " + Math.round(p * 100) + "% (7.7 MB, cached after first use)"));
    status("Initialising ESM2…");
    esmSession = await ort.InferenceSession.create(esmBuf, { executionProviders: ["wasm"] });
    const clfBuf = await fetchWithProgress("/variantscope/classifier.onnx",
      p => status("Downloading classifier… " + Math.round(p * 100) + "%"));
    clfSession = await ort.InferenceSession.create(clfBuf, { executionProviders: ["wasm"] });
    if (!geneDb) geneDb = await (await fetch("/variantscope/genes.json")).json();
  })();
  try { await loading; } finally { loading = null; }
}

async function getSequence(gene, status) {
  if (!geneDb) geneDb = await (await fetch("/variantscope/genes.json")).json();
  if (geneDb[gene]) return { accession: geneDb[gene].accession, sequence: geneDb[gene].sequence,
                             source: "bundled sequence",
                             isoformLabel: "Canonical isoform (bundled sequence, verified against the UniProt reviewed entry)",
                             ambiguousAccessions: [] };
  status("Fetching " + gene + " sequence from UniProt\u2026");
  const q = encodeURIComponent("gene_exact:" + gene + " AND organism_id:9606 AND reviewed:true");
  const url = "https://rest.uniprot.org/uniprotkb/search?query=" + q +
              "&fields=accession,id,gene_primary,cc_alternative_products,sequence&format=json&size=10";
  const res = await fetch(url);
  if (!res.ok) throw new Error("UniProt lookup failed for gene " + gene + " (HTTP " + res.status + "). Check your connection and try again.");
  const data = await res.json();
  if (!data.results || !data.results.length)
    throw new Error("Unknown gene: " + gene + " was not found in reviewed human UniProt. Check the symbol (for example TP53 or BRCA1) and use the official human gene symbol.");
  /* Prefer an entry whose primary gene name matches exactly, then verify
     canonical status: the displayed isoform in the alternative-products
     comment is the canonical sequence. No such comment means a single
     reviewed sequence. Anything else is labelled as selected, not canonical. */
  const primary = r => ((r.genes || [])[0] || {}).geneName ? r.genes[0].geneName.value : "";
  const exact = data.results.filter(r => primary(r).toUpperCase() === gene);
  const r = exact.length ? exact[0] : data.results[0];
  const accessions = [...new Set(data.results.map(x => x.primaryAccession))];
  let displayed = null, hasAlt = false;
  for (const c of (r.comments || [])) {
    if (c.commentType !== "ALTERNATIVE PRODUCTS") continue;
    hasAlt = true;
    for (const iso of (c.isoforms || []))
      if (iso.isoformSequenceStatus === "Displayed") displayed = (iso.isoformIds || [])[0] || null;
  }
  /* UniProt canonical sequence is the displayed isoform. Its suffix is not
     always -1: MEN1 displays O00255-2 and MYC displays P01106-2. The entry
     sequence returned by UniProt is that displayed isoform sequence. */
  const canonicalVerified = !hasAlt || (displayed !== null &&
    displayed.startsWith(r.primaryAccession + "-"));
  const isoformLabel = canonicalVerified
    ? "Canonical isoform (UniProt reviewed entry" + (displayed ? ", displayed isoform " + displayed : ", single reviewed sequence") + ")"
    : "Selected reviewed UniProt sequence (canonical status could not be verified for this entry)";
  return { accession: r.primaryAccession, sequence: r.sequence.value,
           source: "UniProt reviewed human", isoformLabel,
           ambiguousAccessions: accessions.length > 1 ? accessions : [] };
}

async function runEsm(windowSeq) {
  const ids = [VOCAB["<cls>"]];
  for (const c of windowSeq) ids.push(VOCAB[c] !== undefined ? VOCAB[c] : VOCAB["<unk>"]);
  ids.push(VOCAB["<eos>"]);
  const inputIds = new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]);
  const attn = new ort.Tensor("int64", BigInt64Array.from(ids.map(() => 1n)), [1, ids.length]);
  const out = await esmSession.run({ input_ids: inputIds, attention_mask: attn });
  const names = Object.keys(out);
  const logits = out.logits || out[names[0]];
  const hidden = out[names.find(n => n !== "logits")];
  return { logits: logits.data, hidden: hidden.data, len: windowSeq.length };
}

async function predict(gene, changeText, status) {
  const specific = nonMissenseError(gene, changeText);
  if (specific) throw new Error(specific);
  const parsed = parseChange(changeText);
  if (!parsed)
    throw new Error("Could not read that protein change. Use a missense change like p.Arg248Gln or R248Q.");
  const { wt, position, mut } = parsed;
  if (!AA_ORDER.includes(wt) || !AA_ORDER.includes(mut))
    throw new Error("Wild-type and mutant must be standard amino acids.");
  if (wt === mut) throw new Error(missenseOnlyError(gene, "a synonymous change", "The amino acid stays the same, so there is no substitution to score."));
  await loadModels(status);
  const entry = await getSequence(gene.toUpperCase(), status);
  const seq = entry.sequence;
  if (position < 1 || position > seq.length)
    throw new Error("Invalid position " + position + ": " + gene.toUpperCase() + " (" + entry.accession +
      ", " + entry.isoformLabel + ", " + entry.source + ") is " + seq.length +
      " amino acids long, so valid positions are 1 to " + seq.length + ".");
  const actual = seq[position - 1];
  if (actual !== wt)
    throw new Error("Wild-type mismatch: you entered " + wt + " at position " + position + ", but " +
      gene.toUpperCase() + " (" + entry.accession + ", " + entry.isoformLabel + ", " + entry.source +
      ", length " + seq.length + ") has " + actual + " there. Expected " + actual + ", got " + wt +
      ". This often means the change uses different transcript or isoform numbering. Check the numbering against " +
      entry.accession + " and try again.");
  const start = Math.max(0, position - 1 - WINDOW);
  const end = Math.min(seq.length, position + WINDOW);
  const win = seq.slice(start, end);
  const idx = position - 1 - start;
  const mutWin = win.slice(0, idx) + mut + win.slice(idx + 1);
  status("Running ESM2 on wild-type and mutant windows…");
  const wtOut = await runEsm(win);
  const mutOut = await runEsm(mutWin);
  const H = 320, pos = idx + 1;
  const delta = [], mean = [];
  for (let i = 0; i < H; i++)
    delta.push(mutOut.hidden[pos * H + i] - wtOut.hidden[pos * H + i]);
  for (let i = 0; i < H; i++) {
    let s = 0;
    for (let j = 1; j <= win.length; j++) s += wtOut.hidden[j * H + i];
    mean.push(s / win.length);
  }
  const logSoftmax = (arr, off) => {
    let mx = -Infinity;
    for (let i = 0; i < 33; i++) mx = Math.max(mx, arr[off + i]);
    let s = 0;
    for (let i = 0; i < 33; i++) s += Math.exp(arr[off + i] - mx);
    return mx + Math.log(s);
  };
  const lse = logSoftmax(wtOut.logits, pos * 33);
  const logOdds = (wtOut.logits[pos * 33 + VOCAB[mut]] - lse) -
                  (wtOut.logits[pos * 33 + VOCAB[wt]] - lse);
  const feats = phase1Features(wt, mut, position).concat(delta, mean, [logOdds]);
  const input = new ort.Tensor("float32", Float32Array.from(feats), [1, feats.length]);
  const out = await clfSession.run({ input });
  const probs = out.probabilities.data;
  const raw = probs[1];
  const eps = 1e-6, pc = Math.min(1 - eps, Math.max(eps, raw));
  const calibrated = 1 / (1 + Math.exp(-(PLATT_A * Math.log(pc / (1 - pc)) + PLATT_B)));
  const training = await loadTrainingGenes();
  return { gene: gene.toUpperCase(), wt, position, mut, accession: entry.accession,
           source: entry.source, isoformLabel: entry.isoformLabel, seqLength: seq.length,
           deltaNorm: Math.sqrt(delta.reduce((s, x) => s + x * x, 0)),
           ambiguousAccessions: entry.ambiguousAccessions || [],
           trainingStatus: training ? (training.has(gene.toUpperCase()) ? "represented" : "not-represented") : "unavailable",
           raw, calibrated, logOdds,
           blosum: BLOSUM[AA_ORDER.indexOf(wt)][AA_ORDER.indexOf(mut)],
           grantham: GRANTHAM[AA_ORDER.indexOf(wt)][AA_ORDER.indexOf(mut)] };
}

function band(p) {
  /* Neutral model-score bands. These describe the model output only.
     They are not clinical evidence categories, and a score near 0.5 is
     not a VUS classification. */
  if (p >= 0.85) return ["High model score towards pathogenic classification", "The model score is high towards the pathogenic class. This is a model score, not clinical evidence."];
  if (p >= 0.60) return ["Moderate model score towards pathogenic classification", "The model score leans towards the pathogenic class, with uncertainty. This is a model score, not clinical evidence."];
  if (p > 0.40) return ["Indeterminate model score", "The model score is near the middle, so the model does not separate this variant confidently. This is not a clinical classification."];
  if (p > 0.15) return ["Moderate model score towards benign classification", "The model score leans towards the benign class, with uncertainty. This is a model score, not clinical evidence."];
  return ["High model score towards benign classification", "The model score is high towards the benign class. This is a model score, not clinical evidence."];
}


function probabilityConvention(p) {
  return "p(pathogenic) = " + p.toFixed(3) +
    ", the model-estimated probability of pathogenic classification under the research evaluation setting. " +
    "This is always the pathogenic probability, never the benign probability. " +
    "The predicted class is " + (p >= 0.5 ? "pathogenic because the value is at or above" : "benign because the value is below") +
    " the 0.50 threshold.";
}

function buildReportFields(r, bandName, dateText) {
  return {
    "rep-title": "VariantScope prediction report: " + r.gene + " p." + r.wt + r.position + r.mut,
    "rep-date": "Generated " + (dateText || new Date().toISOString().slice(0, 10)) + " in the browser. Research use only.",
    "rep-variant": r.gene + " p." + r.wt + r.position + r.mut + " (reference " + r.wt + ", position " + r.position + ", mutant " + r.mut + ")",
    "rep-accession": r.accession + ". " + r.isoformLabel + ". Source: " + r.source + ". Length " + r.seqLength + " amino acids.",
    "rep-validation": "Passed. Position " + r.position + " is " + r.wt + " in " + r.accession + ".",
    "rep-class": (r.calibrated >= 0.5 ? "Pathogenic" : "Benign") + " at threshold 0.50, because p(pathogenic) = " + r.calibrated.toFixed(3) + " is " + (r.calibrated >= 0.5 ? "at or above" : "below") + " 0.50. Score band: " + bandName + ".",
    "rep-prob": probabilityConvention(r.calibrated),
    "rep-raw": r.raw.toFixed(3) + " before Platt calibration. This raw score is also on the pathogenic side of the scale.",
    "rep-esm": "ESM2 zero-shot log-odds " + r.logOdds.toFixed(2) + "; embedding delta norm " + r.deltaNorm.toFixed(2) + "; BLOSUM62 " + r.blosum + "; Grantham distance " + r.grantham + ".",
    "rep-training": r.trainingStatus === "represented" ? "Gene represented in training data. The deployment model was retrained on the complete modelling dataset, so this is not evidence of unseen-gene generalisation."
      : r.trainingStatus === "not-represented" ? "Gene not represented in training data. The unseen-gene AUROC of 0.8956 is the relevant performance estimate."
      : "Gene status unavailable. The training gene list could not be loaded."
  };
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("demo-form");
  const statusEl = document.getElementById("demo-status");
  const resultEl = document.getElementById("demo-result");
  const btn = document.getElementById("demo-btn");
  const status = t => { statusEl.textContent = t; };
  let lastReport = null;
  document.getElementById("report-btn").addEventListener("click", () => {
    if (!lastReport) return;
    const fields = buildReportFields(lastReport.r, lastReport.bandName);
    for (const [id, text] of Object.entries(fields))
      document.getElementById(id).textContent = text;
    window.print();
  });
  document.querySelectorAll("[data-example]").forEach(el => {
    el.addEventListener("click", () => {
      const [g, c] = el.dataset.example.split(" ");
      document.getElementById("gene").value = g;
      document.getElementById("change").value = c;
      form.requestSubmit();
    });
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const gene = document.getElementById("gene").value.trim();
    const change = document.getElementById("change").value.trim();
    if (!gene || !change) { status("Enter a gene symbol and a protein change."); return; }
    btn.disabled = true; resultEl.hidden = true;
    try {
      const r = await predict(gene, change, status);
      const [bandName, bandText] = band(r.calibrated);
      const pct = Math.round(r.calibrated * 100);
      document.getElementById("res-title").textContent =
        r.gene + " p." + r.wt + r.position + r.mut;
      const meta = [
        ["Gene symbol", r.gene],
        ["Reference protein", r.accession],
        ["Reference sequence type", r.isoformLabel],
        ["Reference amino acid", r.wt],
        ["Mutant amino acid", r.mut],
        ["Position", String(r.position) + " of " + r.seqLength],
        ["Sequence validation", "Passed: position " + r.position + " is " + r.wt + " in " + r.accession]
      ];
      if (r.ambiguousAccessions.length > 1)
        meta.push(["Mapping note", "UniProt returned " + r.ambiguousAccessions.length +
          " reviewed entries for this gene (" + r.ambiguousAccessions.join(", ") +
          "). This prediction used " + r.accession + "."]);
      document.getElementById("res-meta").innerHTML = meta.map(
        ([k, v]) => "<div><dt>" + k + "</dt><dd></dd></div>").join("");
      document.querySelectorAll("#res-meta dd").forEach((dd, i) => { dd.textContent = meta[i][1]; });
      document.getElementById("res-class").textContent =
        "Predicted class: " + (r.calibrated >= 0.5 ? "Pathogenic" : "Benign") +
        " (threshold 0.50, shown separately from the probability below)";
      document.getElementById("res-prob").textContent = pct + "%";
      document.getElementById("res-bar-fill").style.width = pct + "%";
      document.getElementById("res-band").textContent = bandName;
      document.getElementById("res-explain").textContent =
        bandText + " Read the probability as p(pathogenic) = " + r.calibrated.toFixed(3) +
        ", the model-estimated probability of pathogenic classification. It is not a benign probability: a value below 0.50 gives a benign predicted class." +
        " (raw model score " + r.raw.toFixed(3) + "). ESM2 zero-shot log-odds " +
        r.logOdds.toFixed(2) + " (more negative means the mutant is less compatible with evolutionary context); " +
        "BLOSUM62 " + r.blosum + ", Grantham distance " + r.grantham + ".";
      document.getElementById("res-training").textContent =
        r.trainingStatus === "represented"
          ? "Gene represented in training data. The deployment model was retrained on the complete modelling dataset, so a prediction for a represented gene is not evidence of unseen-gene generalisation. The unseen-gene AUROC of 0.8956 is the honest estimate for a new gene."
          : r.trainingStatus === "not-represented"
          ? "Gene not represented in training data. The unseen-gene AUROC of 0.8956 is the relevant performance estimate for a gene like this."
          : "Gene status unavailable: the training gene list could not be loaded, so representation in training data could not be checked for this prediction.";
      document.getElementById("about-accession").textContent =
        r.accession + ", " + r.isoformLabel + ", source: " + r.source + ", length " + r.seqLength + " amino acids.";
      document.getElementById("score-raw-fill").style.width = Math.round(r.raw * 100) + "%";
      document.getElementById("score-raw-val").textContent = r.raw.toFixed(3);
      document.getElementById("score-cal-fill").style.width = pct + "%";
      document.getElementById("score-cal-val").textContent = r.calibrated.toFixed(3);
      lastReport = { r, bandName, pct };
      document.getElementById("report-btn").hidden = false;
      resultEl.hidden = false;
      status("");
    } catch (err) {
      status("Error: " + err.message);
    } finally { btn.disabled = false; }
  });
});

if (typeof module !== "undefined" && module.exports) module.exports = { band, buildReportFields, probabilityConvention, parseChange, nonMissenseError };
