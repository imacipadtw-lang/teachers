const H=require('./run.js'),fs=require('fs'),path=require('path');
(async()=>{await H.init();let bad=0,n=0;const verbose=process.argv[2]==='-v';
for(const mf of ['../tts/meta_canon.json','../tts/meta_var.json']){for(const m of JSON.parse(fs.readFileSync(mf))){
 if(!fs.existsSync(path.join('..',m.file)))continue;
 const sp=PronLex.spec(H.ID2FOOD[m.food]);sp.debug=true;
 const r=await Pron.assess(H.readWav(path.join('..',m.file)),sp);n++;
 const st=r.words.map(w=>w.said+(w.form?':'+w.form:'')+(w.heard?':'+w.heard:'')).join(',');
 const exp={canon:'canon,canon,canon,canon',add_pl:'canon,canon,canon,form:plural+',no_pl:'canon,canon,canon,form:plural-',no_some:'canon,canon,missing,canon',no_want:'canon,missing,canon,canon',other_food:'canon,canon,canon,rival:noodles'}[m.variant]||'canon,canon,canon,canon';
 if(st!==exp){bad++;console.log('MISMATCH',m.food,m.variant,m.voice,'got',st,JSON.stringify(r.dbg.rivalFit||''));}
 if(verbose)console.log((m.food+'/'+m.variant+'/'+m.voice).padEnd(34),H.brief(r));
}}console.log('structure check',n,'clips, wrong',bad);})();
