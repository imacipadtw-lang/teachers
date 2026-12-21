/* 句子的示範語音（合成語音，不是真人錄音；檔案在 voice/）。key 是小寫的英文句子，U.say() 會先找這裡。 */
(function () {
  var V = (window.MP_VOICES = window.MP_VOICES || {});
  /* 示範書 Are You a Fish? 的九句（2026.12.21，同一個美式英語女聲） */
  var C = {"are you a fish?": "q_fish", "no, i am a bag.": "a_bag", "no, i am a bottle.": "a_bottle", "no, i am a light.": "a_light", "no, i am a bike.": "a_bike", "no, i am a bus!": "a_bus", "yes, i am a fish. help!": "t_help", "can you help?": "e_canhelp", "yes, i can!": "e_yescan"};
  Object.keys(C).forEach(function (k) { V[k] = { u: 'voice/' + C[k] + '.mp3', clip: 1 }; });
})();
