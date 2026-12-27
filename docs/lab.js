'use strict';
const $ = id => document.getElementById(id);
const { solve, probe, recommend, fmt } = AliasLab;
let zh = /^zh/i.test(navigator.language);
const t = (en,cn) => zh ? cn : en;
const copy = {
  subtitle: ['Signal sampling experiments','信号采样实验室'],
  kicker: ['Experiment 01  /  Aliasing','实验 01  /  频率混叠'],
  title: ['Was it 7 Hz or 17 Hz?', '是 7 Hz 还是 17 Hz？'],
  lead: ['At 10 samples per second, two different waves hit every dot together. Try 12 Hz, then 13 Hz. When can you tell them apart?', '每秒采样 10 次，两条波形会穿过完全相同的采样点。把采样率换成 12 Hz，再试试 13 Hz。什么时候才能分清它们？'],
  sample: ['Sample rate', '采样率'],
  analyse: ['Find every possible source', '反推所有可能的原频率'],
  measure: ['01  /  Observations','01  /  输入观测值'],
  speed: ['Rate (Hz)','采样率 (Hz)'],
  peak: ['Peak (Hz)','峰值 (Hz)'],
  error: ['Error ± (Hz)','误差 ± (Hz)'],
  add: ['＋ Add observation','＋ 添加观测'],
  max: ['Source ceiling (Hz)','原信号频率上限 (Hz)'],
  limits: ['Use 1–8 readings of one steady tone. Enter 1–500 Hz for rates and 0.01–500 Hz for the ceiling. Peaks range from zero to half the rate. Use up to two decimals.', '输入同一稳定单频信号的 1 至 8 次观测。采样率 1–500 Hz，上限 0.01–500 Hz，峰值从零到采样率的一半。最多两位小数。'],
  result: ['02  /  Possible frequencies','02  /  候选频率'],
  work: ['Show the intersection after each reading','查看每次观测后剩余的候选频率'],
  plan: ['03  /  Test another rate','03  /  尝试新的采样率'],
  source: ['Source (Hz)','原频率 (Hz)'],
  folded: ['Ideal peak (Hz)','理想峰值 (Hz)'],
  reading: ['With error (Hz)','含误差读数 (Hz)'],
  newPeak: ['Observed peak at this rate (Hz)','新采样率下实测峰值 (Hz)'],
  apply: ['Add reading', '纳入观测'],
  method: ['How to read the result','怎样解读结果'],
  model: ['For a real tone f sampled uniformly at rate s, the peak a is the distance to the nearest multiple of s. The top plot uses two fixed unit cosines with zero phase. The solver below uses only the measured peak frequencies. It intersects all closed intervals consistent with the absolute errors and source ceiling.', '以固定采样率 s 测量频率为 f 的实单频信号时，折叠峰值 a 等于 f 到 s 最近整数倍的距离。顶部示意图始终使用两条初相位为零的单位余弦。下方计算仅使用峰值频率，在频率上限内求满足所有绝对误差约束的闭区间交集。'],
  metric: ['The suggested rate maximizes the smallest gap between projected bands minus twice the next error. We try integer rates from 8 to 24 Hz, prefer the lower rate in ties and skip ideal projections touching zero or half the rate. A positive margin separates the bands, even if uncertainty remains inside them.', '建议值取自 8–24 Hz 的整数采样率。用预测峰值区间之间的最小间距减去两倍新误差，选择余量最大的采样率，并列时取较低者。跳过理想峰值可能落在零或采样率一半的情况。正余量可以区分不同区间，区间内部仍可能有不确定性。'],
  caveat: ['At zero or half the rate, a tone can disappear at certain phases. A missing peak is not a zero reading. Multiple tones, uncertain clocks, drift, filtering and raw signal estimation are outside this model.', '峰值落在零或采样率一半时，某些相位下信号可能完全消失。没有检测到峰值时请勿填零。本模型不处理多频信号、采样时钟误差、频率漂移、滤波或从原始波形估计峰值。'],
  footer: ['Synthetic examples · All calculations stay on this device','合成示例 · 所有计算在本机完成']
};
const examples = [
  [['Two answers','两个解'],0,null],
  [['With error','加入误差'],0.5,null],
  [['One answer','唯一解'],0,4],
  [['Conflict','观测冲突'],0,2]
];
const rates = [10,12,13,16];
let example = 0, rate = 10;
function buttons(id, entries, selected, choose) {
  $(id).replaceChildren(...entries.map((label,i) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-pressed',i===selected);
    b.onclick = () => {
      choose(i);
      [...$(id).children].forEach((el,j) => el.setAttribute('aria-pressed',i === j));
    };
    return b;
  }));
}
function trace() {
  const svg = $('trace'), width = svg.clientWidth;
  const x = time => (26+(width-42)*time*2).toFixed(2);
  const y = a => (86-73*a).toFixed(2);
  const point = (f,time) => y(Math.cos(2*Math.PI*f*time));
  const same = rate===10 || rate===12;
  const paths = [];
  for (let k=0;k<=10;k++) {
    const u=x(k/20);
    paths.push('<path stroke="#254555" d="M'+u+' 7v158"/>');
    if (k%2===0 && (width>405 || k%4===0 || k===10))
      paths.push('<text x="'+u+'" y="188" text-anchor="middle">'+k*50+'</text>');
  }
  for (let k=-2;k<=2;k++) {
    paths.push('<path stroke="'+(k===0?'#426170':'#254555')+'" d="M26 '+y(k/2)+'h'+(width-42)+'"/>');
    if (k%2===0) paths.push('<text x="17" y="'+y(k/2)+'" dy="4" text-anchor="end">'+k/2+'</text>');
  }
  for(const f of [7,17]) {
    const d = Array.from({length:681},(_,k) => x(k/1360)+' '+point(f,k/1360)).join('L');
    paths.push('<path fill="none" stroke-width="2.1" stroke="'+(f===7?'#63f4c1':'#ffca70')+'" stroke-dasharray="'+(f===7?'none':'6 4')+'" d="M'+d+'"/>');
  }
  for(let n=0;n<=rate/2;n++) {
    const u = x(n/rate), a = point(7,n/rate), b = point(17,n/rate);
    paths.push('<path d="M'+u+' 6v159" stroke="#ffffff55" stroke-dasharray="2 4"/>');
    paths.push('<circle cx="'+u+'" cy="'+b+'" r="5.5" fill="#ffca70" stroke="#102a37" stroke-width="1.4"/>');
    paths.push('<circle cx="'+u+'" cy="'+a+'" r="'+(a===b?3.4:5.5)+'" fill="#63f4c1" stroke="#102a37" stroke-width="1.4"/>');
  }
  svg.innerHTML = '<g font-size="12" fill="#b5ccd5" font-family="Consolas,monospace">'+paths.join('')+'</g>';
  $('verdict').className = same?'':'different';
  $('verdict').textContent = same ? t('Identical samples','采样点重合') : t('Distinct samples','采样点可区分');
  const [a,b] = [7,17].map(f => AliasLab.fold(f,rate));
  $('why').textContent = (same ? t('Both peaks fold to '+a+' Hz.','两者的折叠峰值都是 '+a+' Hz。') :
      t('The peaks fold to '+a+' and '+b+' Hz, respectively.','两个折叠峰值分别为 '+a+' Hz 和 '+b+' Hz。')) +
      t('  Horizontal axis in ms.','  横轴单位为毫秒。');
  svg.setAttribute('aria-label',rate+' Hz. '+$('verdict').textContent+' · '+$('why').textContent);
}
function readings() {
  return [...$('rows').children].map(row => {
    const [rate,peak,error] = [...row.querySelectorAll('input')].map(x=>x.value);
    return {rate,peak,error};
  });
}
function renderRows(rows) {
  $('rows').replaceChildren(...rows.map((row,i) => {
    const div = document.createElement('div');
    div.className = 'row';
    [row.rate,row.peak,row.error].forEach((v,j) => {
      const field = document.createElement('input');
      field.inputMode = 'decimal';
      field.autocomplete = 'off';
      field.value = v;
      field.setAttribute('aria-label',(i+1)+' · '+t(...copy[['speed','peak','error'][j]]));
      div.append(field);
    });
    const del = document.createElement('button');
    del.disabled = rows.length===1;
    del.textContent = '×';
    del.setAttribute('aria-label',t('Remove row ','删除第 ')+(i+1)+t('',' 行'));
    del.onclick = () => {
      renderRows(readings().filter((_,j)=>j!==i));
      edit();
      $('rows').children[Math.min(i,rows.length-2)].firstChild.focus();
    };
    div.append(del);
    return div;
  }));
  $('add').disabled = rows.length>=8;
  $('capture').hidden = rows.length>=8;
}
function edit() {
  example = -1;
  for(const el of $('examples').children) el.setAttribute('aria-pressed','false');
  $('newPeak').value = '';
  compute();
}
function preset(i) {
  example = i;
  const [,error,third] = examples[i];
  const rows = [{rate:10,peak:3,error},{rate:12,peak:5,error}];
  if(third!==null) rows.push({rate:13,peak:third,error});
  renderRows(rows);
  $('max').value = 25;
  $('trial').value = 13;
  $('tolerance').value = error;
  $('newPeak').value = '';
  compute();
}
function band([l,r]) {
  return l===r ? fmt(l) : '['+fmt(l)+', '+fmt(r)+']';
}
function say(id,text,warn=false) {
  $(id).textContent = text;
  $(id).classList.toggle('warn',warn);
}
function reason(error) {
  if(!zh) return error.message;
  const m = error.message.match(/^Row (\d+) exceeds ([\d.]+)/);
  return m ? '第 '+m[1]+' 行峰值超出了奈奎斯特频率 '+m[2]+' Hz。' :
    '请检查数值范围 '+error.message.split(' ')[1]+' Hz，最多两位小数。';
}
function compute() {
  $('invalidPeak').textContent = '';
  let result;
  try {
    result = solve(readings(), $('max').value);
  } catch(e) {
    say('summary',reason(e),true);
    $('valid').hidden = true;
    return;
  }
  const {bands, steps} = result;
  $('valid').hidden = false;
  const n = bands.length;
  const exact = bands.every(([l,r])=>l===r);
  const info = !n ? t('No common solution. Check the readings, errors and ceiling.','没有共同解，请检查观测值、误差和上限。') :
    n===1 ? (exact ? t('One frequency fits within the ceiling.','在给定上限内有唯一解。') : t('One continuous band remains.','剩余一个连续区间。')) :
    (exact ? t(n+' frequencies fit the observations.',n+' 个频率符合观测。') : t(n+' separate candidate regions remain.', '剩余 '+n+' 个独立候选区间。'));
  say('summary',info,!n);
  $('bands').replaceChildren(...bands.map(b => {
    const node = document.createElement('span');
    node.textContent = band(b)+' Hz';
    return node;
  }));
  $('steps').replaceChildren(...steps.map(step=>{
    const node = document.createElement('li');
    node.textContent = fmt(step.rate)+' Hz → '+(step.bands.length ? step.bands.map(band).join(' · ')+' Hz' : '∅');
    return node;
  }));
  $('next').hidden = !n;
  if(!n) return;
  let p;
  try {
    p = probe(bands, $('trial').value, $('tolerance').value);
  } catch(e) {
    say('notice',reason(e),true);
    $('forecast').hidden=true;
    return;
  }
  $('forecast').hidden=false;
  let msg = n===1 ? t('Check the expected reading below.','下表给出了预期读数。') :
      p.separates ? t('Separated with a margin of '+fmt(p.margin)+' Hz.','可以分开，余量为 '+fmt(p.margin)+' Hz。') :
      p.margin===0 ? t('Shared endpoint. A reading can still fit two candidates.','预测区间有共同端点，某一读数仍会对应两个候选。') :
      t('Overlapping predictions. This rate may leave ambiguity.','预测区间有重叠，该采样率可能无法消除歧义。');
  if(p.edge) msg+=' '+t('An ideal peak can hit DC or Nyquist. Check visibility.','理想峰值可能落在直流或奈奎斯特频率，请确认能否观测。');
  say('notice',msg,p.edge||(n>1&&!p.separates));
  $('projection').replaceChildren(...bands.map((b,i)=>{
    const tr = document.createElement('tr');
    for(const v of [b,p.ideal[i],p.predictions[i]]) {
      const cell = document.createElement('td');
      cell.textContent = band(v);
      tr.append(cell);
    }
    return tr;
  }));
  $('advice').hidden = n<2;
  if(n<2) return;
  const best = recommend(bands,$('tolerance').value);
  const usable = best && best.separates;
  $('tip').textContent = usable ?
    t('Best integer rate from 8–24 Hz is '+fmt(best.rate)+' Hz. Margin '+fmt(best.margin)+' Hz.',
      '在 8–24 Hz 整数采样率中，'+fmt(best.rate)+' Hz 最佳，余量为 '+fmt(best.margin)+' Hz。') :
    t('No edge-free integer rate from 8–24 Hz guarantees separation. Try another rate or a tighter error bound if justified.',
      '在 8–24 Hz 的整数中，没有可避开边界并保证区分的采样率。可试其他采样率，或在有依据时缩小误差。');
  $('use').hidden = !usable || p.rate===best.rate;
  if(usable) {
    $('use').textContent = t('Try ','试用 ')+fmt(best.rate)+' Hz';
    $('use').onclick = () => {
      $('trial').value = fmt(best.rate);
      $('newPeak').value='';
      compute();
      $('trial').focus({preventScroll:true});
    };
  }
}
function localize() {
  document.documentElement.lang = zh?'zh-CN':'en';
  document.title = 'Alias Lab · '+ t(...copy.subtitle);
  $('lang').textContent = t('中文','English');
  document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(...copy[el.dataset.i]));
  buttons('rates',rates.map(v=>v+' Hz'),rates.indexOf(rate),i=>{ rate=rates[i]; trace(); });
  buttons('examples',examples.map(([names])=>t(...names)),example,preset);
  trace();
}
$('lang').onclick = () => {
  zh = !zh;
  localize();
  renderRows(readings());
  compute();
};
$('add').onclick = () => {
  renderRows([...readings(),{rate:'',peak:'',error:0}]);
  edit();
  $('rows').lastChild.firstChild.focus();
};
$('apply').onclick = () => {
  const entry = {rate:$('trial').value,peak:$('newPeak').value,error:$('tolerance').value};
  const rows = [...readings(),entry];
  try { solve(rows,$('max').value); }
  catch(e) {
    $('invalidPeak').textContent = reason(e);
    $('newPeak').focus();
    return;
  }
  renderRows(rows);
  edit();
  $('summary').scrollIntoView({block:'center'});
};
$('newPeak').oninput = () => $('invalidPeak').textContent = '';
$('newPeak').onkeydown = e => { if(e.key==='Enter') $('apply').click(); };
$('rows').oninput = $('max').oninput = edit;
$('trial').oninput = $('tolerance').oninput = () => { $('newPeak').value=''; compute(); };
window.addEventListener('resize',trace);
localize();
preset(0);
