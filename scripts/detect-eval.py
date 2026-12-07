#!/usr/bin/env python3
"""Evalue le ContactDetector PHP sur le corpus etiquette api/tests/Corpus.

contact_*.txt = doit etre flagge, normal_*.txt = ne doit pas.
Sortie : JSON {rappel, precision, tp, fp, fn, tn, erreurs[]}.
Usage : python scripts/detect-eval.py [--corpus api/tests/Corpus]
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

# Script PHP jetable : appelle le VRAI detecteur (pas de duplication de regles).
PHP_EVAL = r'''
require "api/vendor/autoload.php";
$d = new App\Services\ContactDetector;
$corpus = $argv[1];
$out = ["tp"=>0,"fp"=>0,"fn"=>0,"tn"=>0,"erreurs"=>[]];
foreach (glob("$corpus/*.txt") as $f) {
    $nom = basename($f);
    $attendu = str_starts_with($nom, "contact_");
    $detecte = $d->analyze(trim((string) file_get_contents($f)))["flagged"];
    if ($attendu && $detecte) $out["tp"]++;
    elseif (!$attendu && $detecte) { $out["fp"]++; $out["erreurs"][] = "FP: $nom"; }
    elseif ($attendu && !$detecte) { $out["fn"]++; $out["erreurs"][] = "FN: $nom"; }
    else $out["tn"]++;
}
$pos = $out["tp"] + $out["fn"];
$flag = $out["tp"] + $out["fp"];
$out["rappel"] = $pos ? round($out["tp"] / $pos, 3) : null;
$out["precision"] = $flag ? round($out["tp"] / $flag, 3) : null;
echo json_encode($out);
'''


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--corpus", default="api/tests/Corpus")
    parser.add_argument("--php", default="php")
    args = parser.parse_args()

    corpus = Path(args.corpus)
    if not corpus.is_dir():
        print(f"Corpus introuvable : {corpus}", file=sys.stderr)
        return 1

    result = subprocess.run(
        [args.php, "-r", PHP_EVAL, str(corpus.resolve())],
        capture_output=True, text=True, check=True,
    )
    metrics = json.loads(result.stdout)

    print(json.dumps(metrics, indent=2, ensure_ascii=False))

    ok = (metrics["rappel"] or 0) >= 0.90 and (metrics["precision"] or 0) >= 0.85
    print(f"\nSeuils CDC : rappel >= 0.90, precision >= 0.85 -> {'OK' if ok else 'ECHEC'}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
