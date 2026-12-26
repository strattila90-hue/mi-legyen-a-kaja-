/* v1.38: natív érzet. A nagyítást a viewport és a style.css touch-action tiltja, itt az iOS-es csippentés és a teljes képernyő van. */
(function(){
["gesturestart","gesturechange"].forEach(function(ev){document.addEventListener(ev,function(e){e.preventDefault()},{passive:false})});
/* Telepített Android appban (APK, vagy a manifest display_override előtti telepítés) az első koppintás vált teljes képernyőre.
   Nyitott ablaknál nem váltunk: a teljes képernyős gyökérelem eltakarná. */
var root=document.documentElement;
if(!IS_STANDALONE||!/Android/.test(UA)||!root.requestFullscreen)return;
document.addEventListener("click",function(){
  if(document.fullscreenElement||matchMedia("(display-mode: fullscreen)").matches||document.querySelector("dialog[open]"))return;
  root.requestFullscreen({navigationUI:"hide"}).catch(function(){});
});
})();
