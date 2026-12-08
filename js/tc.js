/* From the coalescence temperature to the Gibbs energy of activation (<div id="calcTc">), step by step, for the two
   methyl signals of DMF at 60 MHz, which are 9.1 Hz apart. The slider #sTc sets the coalescence temperature. */
(function () {
'use strict';
const { $, PI, sigHtml, fixed, KB, HP, RGAS, DMF_DNU_60 } = NMR;
const row = r => r ? '<span class="l">' + r[0] + '</span><span class="r">' + r[1] + '</span>' : '<span class="rule"></span>';
function show(Tc) {
  const kc = PI * DMF_DNU_60 / Math.SQRT2, T = Tc + 273.15, pre = KB * T / HP, L = Math.log(pre / kc), RT = RGAS * T;
  $('vTc').textContent = Tc + ' °C';
  $('calcTc').innerHTML = [
    ['<i>k</i><sub>c</sub> = πΔν/√2 = 2.22 × 9.1 s<sup>−1</sup>', fixed(kc, 1) + ' s<sup>−1</sup>'],
    ['coalescence temperature <i>T</i><sub>c</sub>', Tc + ' °C (' + fixed(T, 0) + ' K)'],
    ['<i>k</i><sub>B</sub><i>T</i><sub>c</sub>/<i>h</i>', sigHtml(pre, 3) + ' s<sup>−1</sup>'],
    ['<i>k</i><sub>B</sub><i>T</i><sub>c</sub>/(<i>hk</i><sub>c</sub>)', sigHtml(pre / kc, 3)],
    ['natural logarithm of this ratio', fixed(L, 1)],
    ['<i>RT</i><sub>c</sub>', fixed(RT / 1000, 2) + ' kJ mol<sup>−1</sup>'],
    null,
    ['Δ<i>G</i><sup>‡</sup> = <i>RT</i><sub>c</sub> ln[<i>k</i><sub>B</sub><i>T</i><sub>c</sub>/(<i>hk</i><sub>c</sub>)]', fixed(RT * L / 1000, 1) + ' kJ mol<sup>−1</sup>']
  ].map(row).join('');
}
$('sTc').addEventListener('input', e => show(Number(e.target.value)));
show(Number($('sTc').value));
})();
