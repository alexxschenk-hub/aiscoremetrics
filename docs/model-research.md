# Modelle: Quellen und Herleitung

Stand: 12.10.2026. Gilt für die Modelle, die mit dem Kommentar „Weitere Modelle“ im `MODELS`-Array von `public/index.html` stehen (Gemma 4: siehe `gemma4-research.md`).

## Felder

- `tp` / `ap`: Parameter gesamt / aktiv pro Token in Mrd. (Modellkarte). Bei MoE zählt `tp` für den Speicher, `ap` für Prompt-Verarbeitung.
- `gb`: Speicher der Gewichte bei Q4_K_M = Summe der tatsächlichen GGUF-Dateien (ohne `mmproj`/Vision). Gibt es kein Q4_K_M, die Q4_K_XL-Datei von Unsloth; bei Qwen3.5-397B, Nemotron 3 Ultra und Mistral Small 4 liegen beide innerhalb von 1 %.
- `agb`: pro Token gelesene Gewichte. MoE: `gb · ap / tp`. Dicht: `gb` minus Embedding-Tabelle (wird pro Token nur zeilenweise gelesen) – so trifft Llama 3.1 8B die LocalScore-Kalibrierung (RTX 4090 ≈ 123 tok/s).
- `kv`: KV-Cache in GB je 1.024 Tokens = Bytes pro Token · 1.024 / 10⁹, nur Attention-Layer, die mit dem Kontext wachsen.
  - GQA: `Layer · KV-Köpfe · head_dim · 2 (K+V) · 2 Byte`
  - MLA: `Layer · (kv_lora_rank + qk_rope_head_dim) · 2 Byte`
  - Feste Zustände (lineare Attention/KDA, Mamba, Sliding Window) wachsen nicht mit dem Kontext und sind im 1-GB-Overhead enthalten.
- `bpw`: nur wenn die Q4-Datei nicht ≈ 4,85 Bit/Gewicht hat (nativ MXFP4/FP4-trainiert). Andere Quantisierungen skalieren dann von dieser Basis.

## Neue Modelle

| ID | Modell | gesamt / aktiv | Q4-Datei | Quelle Größe | KV-Herleitung | kv |
|---|---|---|---|---|---|---|
| ministral3 | Ministral 3 3B | 3,4B dicht | 2,15 GB | mistralai/Ministral-3-3B-Instruct-2512-GGUF Q4_K_M | 26 L · 8 KV · 128 · 4 B = 106.496 B | 0,109 |
| l31_8 | Llama 3.1 8B | 8B dicht | 4,92 GB | bartowski/Meta-Llama-3.1-8B-Instruct-GGUF Q4_K_M | 32 L · 8 KV · 128 · 4 B = 131.072 B | 0,134 |
| q38_27 | Qwen3.8 27B | 27,8B dicht | 16,46 GB | unsloth/Qwen3.8-27B-GGUF UD-Q4_K_M | 16 Full-Attention-L (von 64) · 4 KV · 256 · 4 B = 65.536 B | 0,067 |
| msmall4 | Mistral Small 4 119B | 119B / 6,5B | 73,76 GB | unsloth/Mistral-Small-4-119B-2603-GGUF UD-Q4_K_M | MLA: 36 L · (256 + 64) · 2 B = 23.040 B | 0,024 |
| glm53flash | GLM-5.3-Flash | 320B / 18B | 199,71 GB | unsloth/GLM-5.3-Flash-GGUF UD-Q4_K_XL | 11 DSA-L (34 linear) · 512 · 2 B ≈ 11.264–12.672 B | 0,012 |
| llama4mav | Llama 4 Maverick | 400B / 17B | 242,77 GB | unsloth/Llama-4-Maverick-17B-128E-Instruct-GGUF Q4_K_M | 48 L · 8 KV · 128 · 4 B = 196.608 B (Chunked Attention ignoriert, konservativ) | 0,201 |
| q35_397 | Qwen3.5 397B-A17B | 397B / 17B | 244,09 GB | unsloth/Qwen3.5-397B-A17B-GGUF Q4_K_M | 15 Full-L (von 60) · 2 KV · 256 · 4 B = 30.720 B | 0,031 |
| nemo3ultra | Nemotron 3 Ultra | 550B / 55B | 359,23 GB | unsloth/NVIDIA-Nemotron-3-Ultra-550B-A55B-GGUF UD-Q4_K_M | 12 Attention-L (48 Mamba) · 2 KV · 128 · 4 B = 12.288 B | 0,013 |
| mlarge3 | Mistral Large 3 | 675B / 41B | 406,99 GB | unsloth/Mistral-Large-3-675B-Instruct-2512-GGUF Q4_K_M | MLA: 61 L · (512 + 64) · 2 B = 70.272 B | 0,072 |
| dsv41flash | DeepSeek V4.1 Flash | 552B (+196B Engram) / 16B Decode | 444,74 GB | vcruz305/DeepSeek-V4.1-Flash-GGUF Q4_K_M (Community) | Modellkarte: 890 B/Token globaler KV (FP4) | 0,0009 |
| dsv4pro | DeepSeek V4 Pro | 1,6T / 49B | 849,68 GB | unsloth/DeepSeek-V4-Pro-0813-GGUF UD-Q4_K_XL (nativ FP4-Experten, Download 865 GB) | Modellkarte: 10 % des KV-Cache von V3.2 (≈ 70 KB/Token) | 0,008 |
| kimik3 | Kimi K3 | 2,8T / 104B | 1.508,67 GB | unsloth/Kimi-K3-GGUF UD-Q4_K_XL (nativ MXFP4-QAT, Download 1,56 TB) | MLA: 24 Gated-MLA-L (69 KDA) · (512 + 64) · 2 B = 27.648 B | 0,028 |

## Ergänzt am 31.12.2026

Auswahl: allgemeine Sprachmodelle eigenständiger Labore mit veröffentlichter 4-Bit-GGUF-Datei unter 450 GB. Nicht dabei: Feintunings, Spezialmodelle (Medizin, Embeddings, GUI) und die Billionen-Klasse (Kimi K3.1 Pro, Amazon Ergo, Mistral Large 4), die auf kein Gerät passt. KV-Cache aus den `config.json` der Originale (nur Schichten, die mit dem Kontext wachsen), INTELLECT-4 geschätzt.

| ID | gesamt / aktiv | GB | kv | Quelle Größe (ohne Angabe: Q4_K_M) |
|---|---|---|---|---|
| nanb43_3 | 4.2 / 6.8 | 2.79 | 0.185 | Nanbeige/Nanbeige4.3-3B-GGUF |
| granite42_8 | 8 / 8 | 5.35 | 0.168 | ibm-granite/granite-4.2-8b-GGUF |
| ornith15_9 | 9 / 9 | 5.78 | 0.034 | ornith-ai/Ornith-1.5-9B-GGUF |
| minicpm5_15 | 15 / 2.5 | 9.78 | 0.029 | bartowski/MiniCPM5-15B-A2.5B-GGUF |
| inkling2mini | 26.4 / 5.4 | 16.61 | 0.034 | unsloth/Inkling-2-Mini-GGUF UD-Q4_K_M |
| bonsai25_27 | 27.8 / 27.8 | 7.67 | 0.067 | prism-ml/Ternary-Bonsai-2.5-27B-GGUF Q2_0 |
| granite42_30 | 28.9 / 28.9 | 17.72 | 0.268 | ibm-granite/granite-4.2-30b-GGUF |
| glimmer15 | 27.8 / 27.8 | 17.31 | 0.014 | bartowski/Muse-Glimmer-1.5-30B-GGUF |
| nemo35light | 31.6 / 3 | 25.27 | 0.006 | unsloth/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF UD-Q4_K_M |
| cascade3 | 31.6 / 3 | 24.73 | 0.006 | bartowski/Nemotron-Labs-Cascade-3-30B-A3B-GGUF |
| nanb43_33 | 33.1 / 33.1 | 20.79 | 0.218 | bartowski/Nanbeige_Nanbeige4.3-33B-GGUF |
| qwen4_35 | 35 / 3 | 20.52 | 0.021 | unsloth/Qwen4-35B-A3B-GGUF UD-IQ4_XS, Teil 1 (ohne 11,52 GB Engram) |
| q3cnext | 80 / 3 | 48.53 | 0.025 | unsloth/Qwen3-Coder-Next-GGUF |
| m5nano | 95.2 / 6.7 | 55.18 | 0.008 | grokked-it/Mistral-5-Nano-95B-A7B-Preview-GGUF MXFP4 |
| laguna21 | 118 / 8 | 71.76 | 0.05 | bartowski/Laguna-S-2.1-GGUF |
| ling32air | 124 / 5.5 | 80.39 | 0.008 | bartowski/Ling-3.2-air-GGUF |
| q38fnext | 125 / 6 | 82.53 | 0.025 | unsloth/Qwen3.8-Flash-Next-GGUF UD-Q4_K_XL (ohne 28,8 GB Engram) |
| hy41flash | 155.5 / 11.3 | 97.81 | 0.014 | Xylolabs/Hy4.1-flash-GGUF (ohne 35,64 GB Engram) |
| intellect4 | 284 / 13 | 166.35 | 0.004 | bartowski/INTELLECT-4-GGUF |
| m5flash | 422.1 / 24.1 | 243.01 | 0.013 | antirez/mistral-5-flash-gguf MXFP4 |
| ling33flash | 560 / 25 | 340.9 | 0.011 | Xylolabs/Ling-3.3-flash-GGUF |
| inkling2small | 594 / 17 | 354.15 | 0.034 | unsloth/Inkling-2-Small-GGUF UD-Q4_K_XL |
| glm54 | 744 / 54 | 427.6 | 0.092 | Xylolabs/GLM-5.4-GGUF |
| dsv41flash | 552 / 16 | 297.9 | 0.0009 | unsloth/DeepSeek-V4.1-Flash-1214-GGUF UD-Q4_K_XL (ohne 208,9 GB Teil mit Engram) |

Geloopte Modelle: Nanbeige4.3 3B (`num_loops` 2), Inkling 2 Mini (3 Durchläufe, 5,4B effektiv laut Modellkarte), GLM-5.4 (28 von 78 Schichten doppelt, 40B → 54B geschätzt).

Architekturdaten aus den jeweiligen `config.json` (bzw. `params.json` bei Mistral Large 3) der Original-Repos auf Hugging Face, Gesamt-/Aktivparameter aus den Modellkarten.

## Einsatzzwecke

- **Chat & Assistenz:** Allzweck-/Instruct-Modelle (Ministral 3, Llama 3.1/4, Qwen3.8, Qwen3.5-397B, Mistral Small 4/Large 3, Nemotron 3 Ultra).
- **Agentic Coding:** Modelle mit Coding-/Agent-Schwerpunkt laut Modellkarte (Qwen3.8 27B, Mistral Small 4 – ersetzt Devstral, GLM-5.3-Flash, DeepSeek V4.1 Flash).
- **Große Modelle:** alles ab ca. 70 GB.

## Hinweise

- DeepSeek V4 Pro (850 GB) und Kimi K3 (1,5 TB) passen auf kein Gerät im Rechner, auch nicht mit Q2_K. Sie sind als Referenz drin.
- DeepSeek V4.1 Flash: Die Q4-Datei enthält die 196B Engram-Parameter, die nur per Token-Lookup gelesen werden. Prompt-Verarbeitung ist mit 16B aktiv konservativ gerechnet (Prefill laut Modellkarte 8B).
- Mistral Large 3: 673B Sprachmodell + 2,5B Vision-Encoder; die GGUF-Größe ist ohne Vision-Teil.

## Intelligenz-Score (ECI)

- Quelle: Epoch Capabilities Index, CSV `https://epoch.ai/data/eci_scores.csv`, Stand 31.12.2026. Bestwert: GPT-Ada = 177,67.
- Im Code: `ECI` in `public/index.html` (Wert, 90-%-Intervall, Modellname bei Epoch). Nur Modelle mit eigenem Epoch-Eintrag bekommen einen Wert; die übrigen zeigen „kein ECI-Wert“ (Mistral Large 3, Mistral Small 4, Ministral 3 3B, Gemma 4 E2B/E4B/12B, Devstral Small 24B, Qwen3-Coder 30B-A3B, GLM-4.5-Air, Qwen3.5 122B-A10B). Der alte „Ministral 3B“ (2024) bei Epoch ist ein anderes Modell als Ministral 3 3B.
- DeepSeek V4 Pro: Epoch-Eintrag „DeepSeek V4 Pro 0813“ (155,3), passend zur verwendeten 0813-GGUF; die April-Preview steht bei 149,1.
- Quantisierung: Epoch bewertet in voller Präzision. Ab Q4 wird der Epoch-Wert unverändert gezeigt (Verlust liegt innerhalb des Intervalls), Q3_K_M × 0,96 und Q2_K × 0,92 als markierte Schätzung.
- Aktualisieren: CSV laden, Werte in `ECI` ersetzen, `ECI_TOP` auf den neuen Bestwert setzen, `npm run seo && npm test`.
