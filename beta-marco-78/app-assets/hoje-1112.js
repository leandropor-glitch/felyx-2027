/* 11/12/2026 (Leandro): clima mais completo na aba Hoje. Mesma fonte pública do painel atual (Open-Meteo, Rio de Janeiro). Nenhum dado do cliente é enviado. */
(function(){
'use strict';
var p=document.getElementById('climaP');if(!p||document.getElementById('hoClima'))return;
var box=document.createElement('div');box.id='hoClima';box.textContent='carregando';p.append(box);
var URLC='https://api.open-meteo.com/v1/forecast?latitude=-22.97&longitude=-43.19&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunset&timezone=America/Sao_Paulo&forecast_days=5';
var n=function(v){return v===null||v===undefined||!isFinite(v)?'–':String(Math.round(Number(v)));};
function mostrar(j){
 var c=j.current,d=j.daily,w=(typeof WMO!=='undefined'&&WMO[c.weather_code])||'';
 var it=[['Sensação',n(c.apparent_temperature)+'°'],['Mín. e máx.',n(d.temperature_2m_min[0])+'° / '+n(d.temperature_2m_max[0])+'°'],['Chuva',n(d.precipitation_probability_max[0])+'%'],['Umidade',n(c.relative_humidity_2m)+'%'],['Vento',n(c.wind_speed_10m)+' km/h'],['Índice UV',n(d.uv_index_max[0])]];
 var dias=d.time.slice(1,5).map(function(t,k){var i=k+1;return '<div><i>'+(k===0?'amanhã':new Date(t+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''))+'</i><b>'+n(d.temperature_2m_max[i])+'°</b><em>'+n(d.precipitation_probability_max[i])+'% chuva</em></div>';}).join('');
 box.innerHTML='<div class="a"><b>'+n(c.temperature_2m)+'°</b><span></span></div><dl>'+it.map(function(x){return '<div><dt>'+x[0]+'</dt><dd>'+x[1]+'</dd></div>';}).join('')+'</dl><div class="d">'+dias+'</div>';
 box.querySelector('.a span').textContent=w;
}
function ler(){fetch(URLC).then(function(r){if(!r.ok)throw 0;return r.json();}).then(mostrar).catch(function(){if(!box.children.length)box.textContent='Clima indisponível agora';});}
ler();setInterval(function(){if(document.visibilityState==='visible')ler();},30*60e3);
})();
/* 12/12 (Claude): o card de conta (Logout) vai para o fim do Hoje, na largura toda; dentro da coluna do avatar ele ficava espremido. */
(function(){
'use strict';
function mover(){var s=document.querySelector('#hud>.stage'),c=document.getElementById('contaSair');if(s&&c&&c.parentElement!==s)s.appendChild(c);}
mover();var n=0,t=setInterval(function(){mover();if(++n>40)clearInterval(t);},250);
})();
