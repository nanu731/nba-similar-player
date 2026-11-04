(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!window.NBA_DATA?.players?.length || !window.NBA_MODEL) {
    $('error').hidden = false;
    return;
  }
  const {players, features, season, validation, source} = NBA_DATA;
  const words = {
    score: ['Similarity score', 'How closely two players match across all eight stats. An identical profile scores 100 out of 100. The number measures statistical resemblance, not the chance that two players are alike.'],
    percentile: ['Percentile', 'A player’s place among the eligible players that season. A value of 80 puts the player around the top fifth for that stat. For example, a high three-point tendency means a larger share of shots came from three.'],
    knn: ['Nearest neighbors', 'The other players whose eight-stat profiles have the smallest overall gaps from the player you chose. Each player can have a different set of neighbors.'],
    per36: ['Per 36 minutes', 'A playing-time adjustment. Divide the season total by minutes played and multiply by 36 to compare players who logged different minutes.'],
    ...Object.fromEntries(features.map(f => [f.key, [f.label, f.definition]]))
  };
  const definitionButton = (id, label) => '<button type="button" class="term" data-term="'+id+'">'+label+'</button>';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const picker = $('picker'), definition = $('definition');
  let anchor, matches, chosen;
  function selectPlayer(p, matchId) {
    anchor = p;
    matches = NBA_MODEL.rank(p).slice(0,5);
    chosen = Math.max(0, matches.findIndex(entry => entry.player.id === matchId));
    $('selected').textContent = p.name;
    $('selection-meta').textContent = p.team+' · '+season+' · '+p.minutes.toLocaleString()+' minutes';
    $('quick-result').textContent = 'Closest twin: '+matches[0].player.name+' · '+matches[0].score.toFixed(1)+'/100';
    $('player-stability').textContent = Number.isInteger(p.repeatCount)
      ? 'Across two sets of games, '+p.repeatCount+' of '+p.name+'’s five twins appeared in both lists.'
      : 'Too few minutes in one half to check this player’s match stability.';
    render();
    $('announce').textContent = p.name+' selected. Closest match: '+matches[0].player.name+'.';
  }
  function saveSelection() {
    const url = new URL(location.href);
    url.searchParams.set('player', anchor.id);
    url.searchParams.set('match', matches[chosen].player.id);
    url.hash = '';
    if (url.href !== location.href) history.pushState(null, '', url.href);
  }
  function restoreSelection() {
    const params = new URLSearchParams(location.search);
    selectPlayer(players.find(p => p.id === params.get('player')) || players.find(p => p.name === 'Stephen Curry') || players[0], params.get('match'));
  }
  function chooseMatch(i) {
    chosen = i;
    render();
    saveSelection();
    $('announce').textContent = 'Comparing '+anchor.name+' with '+matches[i].player.name+'.';
  }
  function drawMap() {
    const points = [[174,46],[350,49],[407,150],[258,205],[96,148]];
    const middle = [256,117];
    const nameParts = anchor.name.split(' ');
    const familyName = /^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(nameParts.at(-1)) ? nameParts.slice(-2).join(' ') : nameParts.at(-1);
    const spokes = points.map(([x,y])=>'<path d="M256 117L'+x+' '+y+'"/>').join('');
    const nodes = matches.map(({player}, i) => {
      const [x,y] = points[i], active = i===chosen;
      return '<g data-rank="'+i+'" role="button" tabindex="0" aria-label="Compare number '+(i+1)+', '+escape(player.name)+'" aria-pressed="'+active+'" class="'+(active?'active':'')+'"><circle cx="'+x+'" cy="'+y+'" r="24" fill="transparent"/><circle class="target '+(active?'chosen':'')+'" cx="'+x+'" cy="'+y+'" r="14"/><text class="rank" x="'+x+'" y="'+y+'">'+(i+1)+'</text></g>';
    }).join('');
    $('map').innerHTML = '<svg viewBox="0 0 510 232" role="group" aria-label="Ranked twin map around '+escape(anchor.name)+'"><g stroke="#a4b698" stroke-width="1" fill="none" opacity=".42"><rect x="10" y="10" width="490" height="211"/><path d="M256 10v211M10 80h58v71H10m490-71h-58v71h58M10 35a90 90 0 0 1 0 161m490-161a90 90 0 0 0 0 161"/><circle cx="256" cy="117" r="56"/><circle cx="68" cy="116" r="24"/><circle cx="442" cy="116" r="24"/></g><g stroke="#d0be9e" stroke-dasharray="3 5" opacity=".72">'+spokes+'</g><rect x="190" y="95" width="132" height="44" rx="22" fill="#f2e9ce"/><text x="'+middle[0]+'" y="115" text-anchor="middle" fill="#14532d" font-size="17" font-family="Fraunces,Georgia" font-weight="650">'+escape(familyName)+'</text><text x="256" y="130" text-anchor="middle" fill="#14532d" font-size="8.5" font-family="Plex,monospace" letter-spacing="1">YOUR PICK</text>'+nodes+'</svg>';
  }
  function render() {
    const {player:rival} = matches[chosen];
    drawMap();
    $('matches').innerHTML = matches.map(({player,score},i)=>'<li><button type="button" class="match" data-rank="'+i+'" aria-pressed="'+(chosen===i)+'" aria-controls="profile"><span class="number">'+String(i+1).padStart(2,'0')+'</span><span><span class="player">'+escape(player.name)+'</span><span class="sub">'+escape(player.team)+(i===0?' · Closest twin':'')+'</span></span><span class="score">'+score.toFixed(1)+'<small>/100</small></span></button></li>').join('');
    const diffs = features.map((f,i)=>({f,i,gap:Math.abs(anchor.p[i]-rival.p[i])})).sort((a,b)=>a.gap-b.gap);
    $('comparison').textContent = anchor.name+' & '+rival.name;
    $('insight').innerHTML = 'They line up most closely in '+definitionButton(diffs[0].f.key,diffs[0].f.label.toLowerCase())+'. Their biggest gap is '+definitionButton(diffs.at(-1).f.key,diffs.at(-1).f.label.toLowerCase())+'.';
    const repeats = anchor.pairRepeats?.[rival.id];
    $('pair-stability').textContent = Number.isInteger(repeats)
      ? rival.name+' made this top five in '+repeats+' of '+validation.bootstrapDraws+' trials that resampled players’ games. This checks how much the list depends on which games are counted.'
      : '';
    const costly = diffs.reduce((best,x) => x.gap*x.f.weight > best.gap*best.f.weight ? x : best);
    const loss = (costly.gap*costly.f.weight).toFixed(1);
    $('insight').insertAdjacentText('beforeend', ' '+costly.f.label+' costs the pair the most similarity points ('+loss+'). '+anchor.name+' records '+format(costly.f,anchor.values[costly.i])+', compared with '+format(costly.f,rival.values[costly.i])+' for '+rival.name+'.');
    $('key').innerHTML = '<span class="legend"><i class="dot"></i>'+escape(anchor.name)+'</span><span class="legend"><i class="diamond"></i>'+escape(rival.name)+'</span>';
    $('recenter').hidden=false;
    $('recenter').textContent='Find twins for '+rival.name+' →';
    $('stats').innerHTML='<table class="stats-table"><thead><tr><th scope="col">Part of their game</th><th class="axis" scope="col">League standing</th><th scope="col">'+escape(anchor.name)+'</th><th scope="col">'+escape(rival.name)+'</th></tr></thead><tbody>'+features.map((f,i)=>'<tr><th scope="row">'+definitionButton(f.key,escape(f.label))+'</th><td class="axis"><div class="track" aria-label="Percentiles '+Math.round(anchor.p[i])+' and '+Math.round(rival.p[i])+'"><i class="dot" style="left:'+anchor.p[i]+'%"></i><i class="diamond" style="left:'+rival.p[i]+'%"></i></div></td><td>'+format(f,anchor.values[i])+'<small class="mobile-standing">'+Math.round(anchor.p[i])+'/100 rank</small></td><td>'+format(f,rival.values[i])+'<small class="mobile-standing">'+Math.round(rival.p[i])+'/100 rank</small>'+'</td></tr>').join('')+'</tbody></table><p class="chart-note">Numbers show season rates. League standing is the '+definitionButton('percentile','percentile')+' rank among eligible players. <span class="wide-note">Marks run from low (left) to high (right).</span> “/36” means '+definitionButton('per36','per 36 minutes')+'.</p>';
  }
  function format(f,v) {return v.toFixed(1)+(f.unit==='%'?'%':f.unit==='/100 FGA'?' /100 shots':' /36');}
  function renderRoster() {
    const query=normalize($('search').value);
    const found=players.filter(p=>normalize(p.name).includes(query));
    $('count').textContent=found.length+' of '+players.length+' eligible players · '+season;
    $('roster').innerHTML=found.length?found.map(p=>'<button type="button" data-player="'+escape(p.id)+'">'+escape(p.name)+' <small>· '+escape(p.team)+'</small></button>').join(''):'<p class="empty">No match. Try a surname. This list includes players with at least 750 minutes in '+season+'.</p>';
    $('roster').scrollTop=0;
  }
  $('choose').disabled=false;
  $('choose').onclick=()=>{ $('search').value='';renderRoster();picker.showModal();$('search').focus(); };
  $('search').oninput=renderRoster;
  $('search').onkeydown=e=>{if(e.key==='Enter'||e.key==='ArrowDown'){const first=$('roster').querySelector('button');if(first){e.preventDefault();e.key==='Enter'?first.click():first.focus();}}};
  $('roster').onclick=e=>{const el=e.target.closest('[data-player]');if(el){picker.close();selectPlayer(players.find(p=>p.id===el.dataset.player));saveSelection();}};
  $('recenter').onclick=()=>{selectPlayer(matches[chosen].player);saveSelection();$('choose').focus();};
  document.addEventListener('click',e=>{
    const match=e.target.closest('[data-rank]');
    if(match){const map=match.closest('svg');chooseMatch(Number(match.dataset.rank));const group=map?$('map'):$('matches');if ($('comparison').getBoundingClientRect().bottom > innerHeight) {
      $('comparison').focus({preventScroll:true});
      $('profile').scrollIntoView({block:'start'});
    } else group.querySelector('[data-rank="'+chosen+'"]').focus({preventScroll:true});
    return;}
    const term=e.target.closest('[data-term]');
    if(term){const key=term.dataset.term; $('def-title').textContent=words[key][0];$('def-copy').textContent=words[key][1];$('full-def').href='#def-'+key;definition.showModal();}
    if(e.target.closest('.close'))e.target.closest('dialog').close();
  });
  $('map').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.closest('[data-rank]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
  $('full-def').onclick=e=>{e.preventDefault();const node=document.querySelector($('full-def').getAttribute('href'));definition.close();node.focus();node.scrollIntoView({block:'center'});};
  for(const dialog of [picker,definition])dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
  $('terms').innerHTML=Object.entries(words).map(([id,[title,copy]])=>'<dt tabindex="-1" id="def-'+id+'">'+escape(title)+'</dt><dd>'+escape(copy)+'</dd>').join('');
  $('method-copy').innerHTML='<p>We compare '+players.length+' players who logged at least 750 regular-season minutes in '+season+'. A traded player has one season profile across all teams. The team label shows their last team that season.</p><h3>How a twin earns its score</h3><p>Each stat becomes a '+definitionButton('percentile','percentile')+' among eligible players. For every pair, we take the absolute gap on each stat, multiply by its weight, and add the eight results. A weighted average gap of 10 percentile points earns 90 out of 100. A player compared with themself scores 100.</p><p>The five '+definitionButton('knn','nearest neighbors')+' are the other players with the smallest distances. This exact search can find close matches across the boundaries that fixed clusters would impose.</p><h3>Why these weights?</h3><p>Stats that repeated more reliably between alternating appearances in 2022–23 received more weight. The weights describe repeatability. Basketball judgment guided the choice of eight stats.</p><p>'+features.map(f=>f.label+' '+(100*f.weight).toFixed(1)+'%').join(' · ')+'.</p><h3>Does the model find the same player twice?</h3><p>In a separate 2021–22 check, profiles built from alternating appearances found the same player in the other half’s top five for 264 of 319 players (82.8%). Equal weights found 234 (73.4%). This tests repeatability across games. Among 248 players with comparable starting-position labels, 70.3% of comparable neighbors shared the player’s position, versus 37.0% in the comparison pool. Position is only a rough role check. An independent shot-location test covered 261 players. Among shots inside 16 feet, the share taken at the rim differed by 12.1 percentage points for eligible twins versus 16.2 across the pool. Human judgments of playstyle remain a separate question.</p><p><a href="'+source+'">Source game logs ↗</a></p>';
  $('limitations').innerHTML='<p>These are statistical twins for one season. A high score describes box-score resemblance. Two players can arrive at the same numbers through different roles, opposing defenses, or shot locations.</p><p>Steals and blocks capture only part of defense. Screens, spacing, matchup difficulty, and off-ball movement are outside these eight measures. Scaling to 36 minutes adjusts for playing time, but pace, teammates, and role still matter.</p><p>The exact order can change. When the two halves of the 2023–24 games were ranked separately, only 1.25 of five other players reappeared on average. Removing one factor kept about 3.0–3.7 of five matches, depending on the factor. Removing assists changed the closest twin for 53.9% of players.</p><p>Every eligible player gets five matches, even when their profile is unusual. This score measures neither talent nor how well a player would replace another on a team.</p>';
  $('method-copy').insertAdjacentHTML('beforeend','<details id="research"><summary>Research behind the model</summary><p><a href="https://www.basketball-reference.com/about/similar.html">Basketball Reference</a> compares career production through Win Shares. Our season-level rates answer a different question.</p><p><a href="https://arxiv.org/abs/1511.04351">Scott Bruce</a> reduces player-tracking measurements to four dimensions. Our eight dimensions stay individually readable.</p><p><a href="https://arxiv.org/abs/2006.07513">Hu, Yang and Xue</a> compare shot-location patterns. Three-point share captures one part of shot preference in box scores.</p><p><a href="methodology.md" download>Download full methodology (.md)</a></p></details>');
  window.addEventListener('popstate', restoreSelection);
  restoreSelection();
})();
