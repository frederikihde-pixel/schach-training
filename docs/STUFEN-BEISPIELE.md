# Beispielpartien der Stufen 1 bis 3 (Stufenversion 2)

Jede Partie: die genannte Stufe gegen Stufe 4, erzeugt mit `node tests/e2e/stufen-beispiele.cjs`. Der Kommentar "Verlust N" hinter einem Zug der
Stufe ist der Bewertungsverlust in Centipawn (100 = eine Bauerneinheit), gemessen mit der Analyse (300 ms, volle Stärke, Deckel 1000). Nur Züge der
Stufe tragen einen Kommentar; die Züge ohne Kommentar spielt Stufe 4. Ab Verlust 150 steht dabei, was passiert ist. Beurteile als Mensch:
Sind die Fehler nachvollziehbar, also Fehler, die ein Anfänger auch macht, und keine Züge, die aus dem Nichts kommen?

## Stufe 1, spielt Weiß (nicht zu Ende gespielt, Zuglimit, 90 Halbzüge)

Summe: 45 Züge, 2 Patzer (ab 300), 4 Fehler (150 bis 299), mittlerer Verlust 47.

```
1. e4 {Verlust 0} Nf6 2. Nc3 {Verlust 57} Nc6 3. Nf3 {Verlust 63} e6 4. g3 {Verlust 29} d5 5. Bg2 {Verlust 144} dxe4 6. Nh4 {Verlust 414 (Patzer): Dieser Zug verlor etwa 4,1 Bauerneinheiten, besser war Zug Sg5.} e5 7. b3 {Verlust 419 (Patzer): Dieser Zug verlor etwa 4,2 Bauerneinheiten, besser war Zug Sxe4.} Qd4 8. Qe2 {Verlust 174 (Fehler): Dieser Zug verlor etwa 1,7 Bauerneinheiten, besser war Zug Lb2.} g5 9. g4 {Verlust 230 (Fehler): Der Springer auf h4 war danach ungedeckt und konnte geschlagen werden.} gxh4 10. g5 {Verlust 134} Bg4 11. gxf6 {Verlust 210 (Fehler): Dieser Zug verlor etwa 2,1 Bauerneinheiten, besser war Zug f3.} Bxe2 12. Kxe2 {Verlust 0} Qd7 13. a3 {Verlust 251 (Fehler): Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug Lxe4.} Nd4+ 14. Kd1 {Verlust 0} Qg4+ 15. f3 {Verlust 0} Qxg2 16. Re1 {Verlust 0} Nxf3 17. a4 {Verlust 0} Rg8 18. a5 {Verlust 0} O-O-O 19. Ne2 {Verlust 0} Nxe1 20. a6 {Verlust 0} Nf3 21. axb7+ {Verlust 0} Kxb7 22. c3 {Verlust 0} Qf1+ 23. Kc2 {Verlust 0} Qxe2 24. b4 {Verlust 0} Qxh2 25. Ra3 {Verlust 0} Ne1+ 26. Kb1 {Verlust 0} Nd3 27. Kc2 {Verlust 0} e3 28. Ra2 {Verlust 0} e2 29. Ra1 {Verlust 0} e1=Q 30. b5 {Verlust 0} Qf1 31. b6 {Verlust 0} Ne1+ 32. Kb1 {Verlust 0} Qd3+ 33. Ka2 {Verlust 0} Qa6+ 34. Kb1 {Verlust 0} Qb5+ 35. Bb2 {Verlust 0} Qd3+ 36. Ka2 {Verlust 0} Qc4+ 37. Kb1 {Verlust 0} Qe4+ 38. Ka2 {Verlust 0} Qd5+ 39. c4 {Verlust 0} Qxc4+ 40. Kb1 {Verlust 0} axb6 41. Ra3 {Verlust 0} Bxa3 42. Bxa3 {Verlust 0} Qd3+ 43. Ka2 {Verlust 0} Qhxd2+ 44. Bb2 {Verlust 0} Qa5+ 45. Ba3 {Verlust 0} b5 *
```

## Stufe 1, spielt Schwarz (nicht zu Ende gespielt, Zuglimit, 90 Halbzüge)

Summe: 45 Züge, 2 Patzer (ab 300), 1 Fehler (150 bis 299), mittlerer Verlust 40.

```
1. Nf3 d5 {Verlust 0} 2. a4 c5 {Verlust 0} 3. d4 Nc6 {Verlust 34} 4. c3 a5 {Verlust 46} 5. dxc5 Nh6 {Verlust 120} 6. Bxh6 gxh6 {Verlust 0} 7. e3 Ra7 {Verlust 162 (Fehler): Dieser Zug verlor etwa 1,6 Bauerneinheiten, besser war Zug e6.} 8. Nbd2 Qd7 {Verlust 85} 9. Bb5 Qd8 {Verlust 65} 10. Ne5 Qc7 {Verlust 0} 11. f4 Ra8 {Verlust 102} 12. Qh5 Bd7 {Verlust 436 (Patzer): Dieser Zug verlor etwa 4,4 Bauerneinheiten, besser war Zug e6.} 13. Nxd7 Bg7 {Verlust 329 (Patzer): Dieser Zug verlor etwa 3,3 Bauerneinheiten, besser war Zug Dxd7.} 14. Nb6 Qd8 {Verlust 115} 15. f5 O-O {Verlust 0} 16. O-O Ne5 {Verlust 0} 17. Nb3 e6 {Verlust 89} 18. Qh3 Bf6 {Verlust 128} 19. Nd4 Kh8 {Verlust 0} 20. Rad1 Qe7 {Verlust 0} 21. fxe6 Bg5 {Verlust 107} 22. Qg3 Ng6 {Verlust 0} 23. Nxa8 Rc8 {Verlust 0} 24. Nf5 Qxc5 {Verlust 0} 25. Bd7 Ne7 {Verlust 0} 26. Bxc8 Nxf5 {Verlust 0} 27. Qe5+ f6 {Verlust 0} 28. Qc7 Qxe3+ {Verlust 0} 29. Kh1 Nh4 {Verlust 0} 30. e7 Ng6 {Verlust 0} 31. Qd8+ Kg7 {Verlust 0} 32. e8=N+ Kf7 {Verlust 0} 33. Nd6+ Kg7 {Verlust 0} 34. Nf5+ Kf7 {Verlust 0} 35. Qxd5+ Kf8 {Verlust 0} 36. Nxe3 Bf4 {Verlust 0} 37. Qc5+ Kf7 {Verlust 0} 38. Qd5+ Kf8 {Verlust 0} 39. Qc5+ Ne7 {Verlust 0} 40. Rxf4 Kf7 {Verlust 0} 41. Qh5+ Ng6 {Verlust 0} 42. Qd5+ Kg7 {Verlust 0} 43. Qxb7+ Ne7 {Verlust 0} 44. Nf5+ Kh8 {Verlust 0} 45. Qxe7 h5 {Verlust 0} *
```

## Stufe 2, spielt Weiß (nicht zu Ende gespielt, Zuglimit, 90 Halbzüge)

Summe: 45 Züge, 1 Patzer (ab 300), 2 Fehler (150 bis 299), mittlerer Verlust 46.

```
1. e4 {Verlust 0} c5 2. Nc3 {Verlust 2} e6 3. Nge2 {Verlust 3} Nc6 4. h3 {Verlust 50} b6 5. Ng1 {Verlust 93} Bb7 6. a4 {Verlust 22} Nf6 7. Nge2 {Verlust 64} Nb4 8. Na2 {Verlust 241 (Fehler): Dieser Zug verlor etwa 2,4 Bauerneinheiten, besser war Zug d3.} Nxe4 9. g3 {Verlust 316 (Patzer): Dieser Zug verlor etwa 3,2 Bauerneinheiten, besser war Zug Sxb4.} Ng5 10. f4 {Verlust 0} Bxh1 11. Kf2 {Verlust 141} Ne4+ 12. Kg1 {Verlust 0} Nxa2 13. Rxa2 {Verlust 0} Bf3 14. Ra1 {Verlust 40} Nxg3 15. f5 {Verlust 234 (Fehler): Dieser Zug verlor etwa 2,3 Bauerneinheiten, besser war Zug Ta3.} Nxf5 16. Bg2 {Verlust 32} Bxg2 17. Kxg2 {Verlust 0} g6 18. h4 {Verlust 101} Bg7 19. Ra3 {Verlust 0} Qc7 20. Rc3 {Verlust 115} Qb7+ 21. Kh3 {Verlust 7} Rc8 22. Rd3 {Verlust 28} d5 23. Qg1 {Verlust 39} Ne7 24. Rf3 {Verlust 0} O-O 25. Rf2 {Verlust 42} Qd7 26. a5 {Verlust 57} e5+ 27. Kg3 {Verlust 0} f5 28. Kh2 {Verlust 0} Nc6 29. b4 {Verlust 84} Rf7 30. c3 {Verlust 57} f4 31. axb6 {Verlust 0} c4 32. b7 {Verlust 82} Rb8 33. h5 {Verlust 56} Qxb7 34. Rf1 {Verlust 121} Qd7 35. hxg6 {Verlust 0} Rf6 36. gxh7+ {Verlust 24} Kh8 37. Qg5 {Verlust 0} f3 38. Nf4 {Verlust 30} exf4 39. d4 {Verlust 0} Rbf8 40. Bd2 {Verlust 0} Qf7 41. Be1 {Verlust 0} Rg6 42. Qh4 {Verlust 0} Ne7 43. Rxf3 {Verlust 0} a6 44. b5 {Verlust 0} a5 45. b6 {Verlust 0} a4 *
```

## Stufe 2, spielt Schwarz (1-0, 75 Halbzüge)

Summe: 37 Züge, 3 Patzer (ab 300), 7 Fehler (150 bis 299), mittlerer Verlust 92.

```
1. Nf3 d5 {Verlust 0} 2. d4 Bf5 {Verlust 20} 3. c4 e6 {Verlust 0} 4. Nc3 Be4 {Verlust 83} 5. g3 Nd7 {Verlust 70} 6. cxd5 Bxd5 {Verlust 480 (Patzer): Dieser Zug verlor etwa 4,8 Bauerneinheiten, besser war Zug exd5.} 7. e4 Bc6 {Verlust 0} 8. Qc2 Bd6 {Verlust 408 (Patzer): Dieser Zug verlor etwa 4,1 Bauerneinheiten, besser war Zug Lb4.} 9. Bg2 Bb4 {Verlust 0} 10. Bg5 Qb8 {Verlust 135} 11. d5 a5 {Verlust 353 (Patzer): Dieser Zug verlor etwa 3,5 Bauerneinheiten, besser war Zug exd5.} 12. dxc6 Ngf6 {Verlust 248 (Fehler): Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug bxc6.} 13. Nd2 bxc6 {Verlust 0} 14. f4 Qb6 {Verlust 83} 15. Nc4 Ng4 {Verlust 291 (Fehler): Dieser Zug verlor etwa 2,9 Bauerneinheiten, besser war Zug Dc5.} 16. Nxb6 cxb6 {Verlust 0} 17. Ke2 Nge5 {Verlust 287 (Fehler): Dieser Zug verlor etwa 2,9 Bauerneinheiten, besser war Zug h6.} 18. Qb1 Bc5 {Verlust 152 (Fehler): Dieser Zug verlor etwa 1,5 Bauerneinheiten, besser war Zug h6.} 19. b3 O-O {Verlust 247 (Fehler): Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug h6.} 20. h3 Ra7 {Verlust 196 (Fehler): Dieser Zug verlor etwa 2,0 Bauerneinheiten, besser war Zug f6.} 21. fxe5 f5 {Verlust 150 (Fehler): Dieser Zug verlor etwa 1,5 Bauerneinheiten, besser war Zug a4.} 22. Rd1 a4 {Verlust 93} 23. Rxd7 b5 {Verlust 124} 24. Rd2 Bb4 {Verlust 0} 25. Qc1 c5 {Verlust 0} 26. exf5 Bxc3 {Verlust 0} 27. Qxc3 axb3 {Verlust 0} 28. Qxb3 c4 {Verlust 0} 29. Qb4 Rc8 {Verlust 0} 30. fxe6 h6 {Verlust 0} 31. e7 Re8 {Verlust 0} 32. Rd8 hxg5 {Verlust 0} 33. Rxe8+ Kh7 {Verlust 0} 34. Rh8+ Kxh8 {Verlust 0} 35. e8=Q+ Kh7 {Verlust 0} 36. Be4+ g6 {Verlust 0} 37. Qxg6+ Kh8 {Verlust 0} 38. Qf8# 1-0
```

## Stufe 3, spielt Weiß (nicht zu Ende gespielt, Zuglimit, 90 Halbzüge)

Summe: 45 Züge, 2 Patzer (ab 300), 6 Fehler (150 bis 299), mittlerer Verlust 80.

```
1. e4 {Verlust 2} e5 2. Nf3 {Verlust 0} d5 3. exd5 {Verlust 0} Nf6 4. b3 {Verlust 125} c6 5. dxc6 {Verlust 59} Nxc6 6. Bb5 {Verlust 0} e4 7. O-O {Verlust 417 (Patzer): Dieser Zug verlor etwa 4,2 Bauerneinheiten, besser war Zug Se5.} Bd6 8. Nc3 {Verlust 223 (Fehler): Dieser Zug verlor etwa 2,2 Bauerneinheiten, besser war Zug Lxc6+.} Qc7 9. Qe2 {Verlust 123} Bf5 10. d3 {Verlust 0} Bg4 11. Qe3 {Verlust 249 (Fehler): Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug Lxc6+.} O-O 12. dxe4 {Verlust 8} Nb4 13. h3 {Verlust 386 (verpasste Chance): Dieser Zug verlor etwa 3,9 Bauerneinheiten, besser war Zug e5.} Nxc2 14. Nd5 {Verlust 506 (Patzer): Der Turm auf a1 war danach ungedeckt und konnte geschlagen werden.} Nxd5 15. hxg4 {Verlust 181 (Fehler): Der Turm auf a1 war danach ungedeckt und konnte geschlagen werden.} Ndxe3 16. Bb2 {Verlust 77} Bh2+ 17. Kh1 {Verlust 98} Nxf1 18. Rxf1 {Verlust 0} Rac8 19. Nxh2 {Verlust 20} Qd8 20. e5 {Verlust 108} Qc7 21. e6 {Verlust 20} fxe6 22. a3 {Verlust 77} Rcd8 23. a4 {Verlust 24} Qa5 24. g5 {Verlust 61} Qd2 25. Be5 {Verlust 200 (Fehler): Dieser Zug verlor etwa 2,0 Bauerneinheiten, besser war Zug Lc1.} Qa5 26. Bg3 {Verlust 75} a6 27. Rg1 {Verlust 251 (Fehler): Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug Lc4.} Qc3 28. Nf3 {Verlust 210 (Fehler): Dieser Zug verlor etwa 2,1 Bauerneinheiten, besser war Zug Lc4.} axb5 29. Be5 {Verlust 4} Qa5 30. Bh2 {Verlust 51} b4 31. Rc1 {Verlust 0} e5 32. Rxc2 {Verlust 0} e4 33. Rc4 {Verlust 59} exf3 34. gxf3 {Verlust 0} Rd1+ 35. Kg2 {Verlust 0} Qxg5+ 36. Rg4 {Verlust 0} Qh5 37. Rg3 {Verlust 0} Rf6 38. Rg4 {Verlust 0} b6 39. a5 {Verlust 0} bxa5 40. Bg1 {Verlust 0} Qxg4+ 41. fxg4 {Verlust 0} Rc6 42. Kh1 {Verlust 0} Re6 43. f4 {Verlust 0} Rh6+ 44. Kg2 {Verlust 0} Rc6 45. Ba7 {Verlust 0} Rd3 *
```

## Stufe 3, spielt Schwarz (nicht zu Ende gespielt, Zuglimit, 90 Halbzüge)

Summe: 45 Züge, 0 Patzer (ab 300), 8 Fehler (150 bis 299), mittlerer Verlust 70.

```
1. e4 e6 {Verlust 24} 2. Nc3 Nf6 {Verlust 7} 3. Be2 Be7 {Verlust 28} 4. d4 d5 {Verlust 0} 5. e5 Ng8 {Verlust 100} 6. Nf3 Nd7 {Verlust 38} 7. Qd3 b6 {Verlust 18} 8. Be3 Rb8 {Verlust 42} 9. Qd2 a6 {Verlust 37} 10. g4 Ra8 {Verlust 56} 11. g5 c6 {Verlust 56} 12. h4 Qc7 {Verlust 0} 13. h5 Qd8 {Verlust 152 (Fehler): Dieser Zug verlor etwa 1,5 Bauerneinheiten, besser war Zug Lb7.} 14. a4 Nf8 {Verlust 20} 15. h6 g6 {Verlust 19} 16. Rb1 Nd7 {Verlust 98} 17. a5 Bb4 {Verlust 0} 18. Qd3 Bb7 {Verlust 60} 19. Bd2 Ne7 {Verlust 12} 20. axb6 Rc8 {Verlust 138} 21. O-O Rf8 {Verlust 201 (Fehler): Dieser Zug verlor etwa 2,0 Bauerneinheiten, besser war Zug c5.} 22. Rfe1 Rg8 {Verlust 171 (Fehler): Dieser Zug verlor etwa 1,7 Bauerneinheiten, besser war Zug Sxb6.} 23. b3 c5 {Verlust 0} 24. Bf1 Rc6 {Verlust 248 (Fehler): Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug Sf5.} 25. Bh3 Qc8 {Verlust 183 (Fehler): Dieser Zug verlor etwa 1,8 Bauerneinheiten, besser war Zug cxd4.} 26. Na4 Qb8 {Verlust 64} 27. Bf1 Ba3 {Verlust 140} 28. b4 cxd4 {Verlust 209 (Fehler): Der Läufer auf a3 war danach ungedeckt und konnte geschlagen werden.} 29. Ra1 Kd8 {Verlust 63} 30. Nxd4 Bb2 {Verlust 110} 31. Nxc6+ Nxc6 {Verlust 20} 32. Nxb2 Ke7 {Verlust 22} 33. f4 f6 {Verlust 255 (Fehler): Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug Tc8.} 34. gxf6+ Kf8 {Verlust 0} 35. Ra3 Qc8 {Verlust 149} 36. Rc1 Qb8 {Verlust 33} 37. Bh3 g5 {Verlust 170 (Fehler): Dieser Zug verlor etwa 1,7 Bauerneinheiten, besser war Zug Dd8.} 38. fxg5 Ncxe5 {Verlust 54} 39. Qxh7 Qe8 {Verlust 0} 40. Re1 Rg6 {Verlust 75} 41. Rxe5 Nxe5 {Verlust 0} 42. Qh8+ Kf7 {Verlust 73} 43. Qh7+ Kf8 {Verlust 0} 44. Qxb7 Nd7 {Verlust 0} 45. h7 Rg8 {Verlust 0} *
```

