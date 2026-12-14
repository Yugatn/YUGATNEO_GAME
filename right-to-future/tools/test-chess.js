var C=require('../minigames/shared/chess-engine.js');
var s=C.initial(); console.log('start', [1,2,3].map(function(d){return C.perft(s,d)}));
var k=C.fromFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'); console.log('kiwi',[1,2,3].map(function(d){return C.perft(k,d)}),'exp 48 2039 97862');
var p3=C.fromFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'); console.log('pos3',[1,2,3,4].map(function(d){return C.perft(p3,d)}),'exp 14 191 2812 43238');
var p4=C.fromFen('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1'); console.log('pos4',[1,2,3].map(function(d){return C.perft(p4,d)}),'exp 6 264 9467');
// fool's mate
var m=C.initial(); [[53,37],[12,28],[54,38],[3,39]].forEach(function(x){ var mv=C.legal(m).filter(function(y){return y.f===x[0]&&y.t===x[1]})[0]; m=C.make(m,mv); }); console.log('mate?',C.status(m));
[1,2,3].forEach(function(l){ var t=Date.now(); var b=C.bestMove(C.initial(),l); console.log('level',l,C.san(C.initial(),b),Date.now()-t,'ms'); });
// mid-game timing
var mid=C.fromFen('r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2QK2R w KQ - 0 8'); var t=Date.now(); var bm=C.bestMove(mid,3); console.log('mid L3',C.san(mid,bm),Date.now()-t,'ms');
[2,3].forEach(function(l){var t=Date.now(); var bm=C.bestMove(mid,l); console.log('mid level',l,C.san(mid,bm),Date.now()-t,'ms');});
var end=C.fromFen('8/8/4k3/8/8/4K3/4P3/8 w - - 0 1'); var t2=Date.now(); console.log(C.san(end,C.bestMove(end,3)),Date.now()-t2);
