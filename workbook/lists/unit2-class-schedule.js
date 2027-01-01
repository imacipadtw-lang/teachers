/* 《Unit 2 Class Schedule》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
const SLOTS = [
  {t:'8:40 ~ 9:20',s:520,e:560,p:'chinese',a:'math'},
  {t:'9:30 ~ 10:10',s:570,e:610,p:'music',a:'english'},
  {t:'10:10 ~ 10:30',s:610,e:630,clean:true},
  {t:'10:30 ~ 11:10',s:630,e:670,p:'science',a:'art'},
  {t:'11:20 ~ 12:00',s:680,e:720,p:'social',a:'pe'}
];

const Q = [
  ["What day is today? It's ______.",['Tuesday','Wednesday','Thursday'],2,'"<b>Tomorrow is Friday.</b>" So today is Thursday.'],
  ['Does Annie have social studies class on Friday?',['Yes, she does.',"No, she doesn't.","We don't know."],1,"Annie's Friday: math, English, art, PE. No social studies."],
  ['Does Peter have PE class on Friday?',['Yes, he does.',"We don't know.","No, he doesn't."],2,"Peter's Friday: Chinese, music, science, social studies. No PE."],
  ["It's nine forty on Friday. Annie is in ______ class.",['music','English','math'],1,'9:40 is in 9:30 ~ 10:10. Annie has <b>English</b> then. (Peter has music.)']
];

const SUBJ = {chinese:['Chinese','📖'],math:['math','➗'],music:['music','🎵'],english:['English','🔤'],science:['science','🔬'],art:['art','🎨'],social:['social studies','🗺️'],pe:['PE','⚽']};
