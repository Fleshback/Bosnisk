import json, re, sys
src = sys.argv[1]
LK = {
 0: "ja ti on ona mi vi oni ne li da i a ali ili šta ko se",
 1: "to ovaj taj onaj moj tvoj naš vaš svoj koji kakav takav",
 2: "za uz nešto ništa sve svi svaki neki sebe",
 3: "u na o po jer ako pa kao",
 4: "niko neko nego dok zar ni niti",
 5: "iako dakle pošto",
 6: "od iz do bez kod zbog oko preko osim protiv iza ispod ispred između pored poput nakon nema",
 7: "sa pod pred među",
 8: "prema",
}
lk = {}
for L, s in LK.items():
    for w in s.split(): lk[w] = L
FUNC_T = set("p r c q".split())
UX = {
 "m-a": "tata", "z-kons": "stvar noć pomoć ljubav smrt krv riječ obitelj", "m-o": "auto",
 "pt": "vrata kola usta leđa pare vijesti roditelji", "stem-s": "ime vrijeme dijete", "osoba": "osoba",
 "flykt": "pas otac posao san momak novac trenutak sastanak mozak pojam doručak ručak petak kurac policajac dobar umoran gladan pametan siguran sretan spreman mrtav",
 "sib": "ruka knjiga noga majka djevojka greška usluga poruka slika",
 "em": "prijatelj ključ muž čaj kraj broj",
 "pl-irr": "čovjek brat dijete oko",
 "pres-irr": "moći htjeti jesti pisati reći ići",
 "past-irr": "ići doći otići izaći naći pronaći umrijeti reći moći početi",
 "ijek": "vidjeti željeti voljeti živjeti razumjeti sjediti boljeti umrijeti",
 "fut-ci": "ići doći otići izaći",
}
ux = {}
for k, s in UX.items():
    for w in s.split(): ux.setdefault(w, []).append(k)
CX = {
 "ne": "Ne razumijem.|Jeg forstår ikke.", "se": "Kako se zoveš?|Hva heter du?",
 "da": "Da, idem.|Ja, jeg går.", "i": "Aida i Irma su ovdje.|Aida og Irma er her.",
 "sve": "Sve je u redu.|Alt er i orden.", "svi": "Svi su ovdje.|Alle er her.",
 "u": "Idem u grad.|Jeg går til byen.", "na": "Na poslu sam.|Jeg er på jobb.",
 "o": "Govorimo o tebi.|Vi snakker om deg.", "po": "Šetam po gradu.|Jeg rusler rundt i byen.",
 "sa": "Idem sa sestrom.|Jeg går med søsteren min.", "pod": "Ključ je pod krevetom.|Nøkkelen er under senga.",
 "pred": "Auto je pred kućom.|Bilen står foran huset.", "među": "To je među nama.|Det er oss imellom.",
 "kod": "Ja sam kod Aide.|Jeg er hos Aida.", "za": "Ovo je za tebe.|Dette er til deg.",
 "li": "Znaš li?|Vet du?", "ko": "Ko je to?|Hvem er det?", "šta": "Šta radiš?|Hva gjør du?",
 "ovaj": "Ovaj grad je lijep.|Denne byen er fin.", "taj": "Taj čovjek je moj otac.|Den mannen er faren min.",
 "koji": "Koji grad?|Hvilken by?", "nema": "Nema vode.|Det er ikke noe vann.",
}
out = []
for line in open(src, encoding="utf8"):
    line = line.rstrip("\n")
    if not line.strip(): continue
    parts = [p.strip() for p in line.split(" ; ")]
    b, t = parts[0], parts[2].split(":")[0]
    keys = {p.split("=")[0] for p in parts[3:]}
    if b in lk and (t in FUNC_T or b == "nema") and "lk" not in keys and not (b == "oko" and t == "n") and not (b == "sam"):
        line += " ; lk=%d" % lk[b]
        if b in CX and "cx" not in keys: line += " ; cx=" + CX[b]
    if b in ux and "ux" not in keys and not (b == "oko" and t == "r"):
        line += " ; ux=" + ",".join(ux[b])
    out.append(line)
open(src, "w", encoding="utf8").write("\n".join(out) + "\n")
