// ERKAM — Suffe kütüphanesi: konusuna göre çizilmiş kapaklar, raflar ve kitabın açılış sayfası
(function (E) {
  'use strict';
  var esc = E.esc, ikon = E.ikon;

  // ---------- Kapak çizimleri (200x300) ----------
  /* eslint-disable */
  var B='<path d="M0 0h9v300H0z" fill="#000" opacity=".17"/><path d="M9 0h1.6v300H9z" fill="#fff" opacity=".2"/>';
  function yz(l,x,y,renk,o){o=o||{};var p=o.p||24;return l.map(function(t,i){return '<text x="'+x+'" y="'+(y+i*p*1.12)+'" font-family="Alexandria,Figtree,sans-serif" font-weight="'+(o.k||700)+'" font-size="'+p+'" letter-spacing="'+(-p*.034)+'" fill="'+renk+'"'+(o.a?' text-anchor="'+o.a+'"':'')+'>'+t+'</text>'}).join('')}
  function suf(renk,x,a){return yz(['Suffe'],x||22,285,renk,{p:12.5,k:600,a:a})}
  function dongu(n,f){var s='',i;for(i=0;i<n;i++)s+=f(i);return s}
  function basak(x,y,b,aci,r,sap){return '<g transform="translate('+x+' '+y+') rotate('+aci+') scale('+b+')"><path d="M0 0V120" stroke="'+sap+'" stroke-width="3.4" stroke-linecap="round"/>'+dongu(6,function(i){var Y=2+i*11;return '<ellipse cx="-6.5" cy="'+Y+'" rx="4.6" ry="8.6" transform="rotate(-24 -6.5 '+Y+')" fill="'+r+'"/><ellipse cx="6.500" cy="'+Y+'" rx="4.6" ry="8.6" transform="rotate(24 6.5 '+Y+')" fill="'+r+'"/>'})+'<ellipse cx="0" cy="-9" rx="4.4" ry="9" fill="'+r+'"/></g>'}
  function hurma(x,y,b){return '<g transform="translate('+x+' '+y+') scale('+b+')"><path d="M-5 0C-3-30-6-62 0-92l8 1C5-60 8-28 9 0z" fill="#8A5528"/>'+dongu(5,function(i){return '<path d="M-5 '+(-12-i*16)+'l13-3" stroke="#6B3F1B" stroke-width="2.6"/>'})+[-160,-128,-92,-56,-22,8,188].map(function(a){return '<path transform="translate(4 -92) rotate('+a+')" d="M0 0C18-13 42-11 58 5 40 1 18 5 0 0z" fill="#1E7A5E"/><path transform="translate(4 -92) rotate('+a+')" d="M0 0C18-6 40-6 58 5" stroke="#0E5A43" stroke-width="1.6" fill="none"/>'}).join('')+'<circle cx="-2" cy="-84" r="4.500" fill="#A8431F"/><circle cx="7" cy="-82" r="4.500" fill="#A8431F"/><circle cx="2" cy="-77" r="4.500" fill="#C2562F"/></g>'}
  var K={
  abdest:['Temizlik ve Abdest','#0E6C7A',function(){return '<path d="M0 0h200v300H0z" fill="#0E6C7A"/><path d="M0 232h200v68H0z" fill="#0A4F5A"/>'+dongu(8,function(i){return '<path d="m'+(i*28-8)+' 246 14-14 14 14-14 14z" fill="#E9D9B8"/><path d="m'+(i*28-1)+' 246 7-7 7 7-7 7z" fill="#0E6C7A"/>'})+'<g transform="translate(12 0)"><path d="M138 158c36-14 36 50 2 48" fill="none" stroke="#C97B3D" stroke-width="8" stroke-linecap="round"/><path d="M84 178C62 172 60 146 44 140l-6 7c14 8 14 42 44 50z" fill="#B0652C"/><path d="M103 146c-26 10-34 42-20 66 8 13 52 13 60 0 14-24 6-56-20-66l-2-20h-16z" fill="#C97B3D"/><path d="M106 152c-18 12-22 36-12 56 3 6 9 8 15 8-14-18-14-44-1-64z" fill="#E6A56A"/><path d="M99 126h28l-5-11h-18z" fill="#A85F29"/><circle cx="113" cy="110" r="5" fill="#C97B3D"/><path d="M88 176h50" stroke="#8E4E1F" stroke-width="3"/><path d="M39 148c-7 20-7 48-7 76" stroke="#C9F0F4" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M4 224h58c0 16-11 25-29 25S4 240 4 224z" fill="#F4E9D2"/><ellipse cx="33" cy="224" rx="29" ry="6" fill="#8FD8E2"/></g>'+yz(['Temizlik','ve Abdest'],22,44,'#F4E9D2')+suf('#F4E9D2')}],
  namaz:['Namaz','#0B4A3A',function(){return '<path d="M0 0h200v300H0z" fill="#0B4A3A"/><path d="M12 300V158C12 116 58 98 100 66c42 32 88 50 88 92v142z" fill="#0F5C48"/><path d="M32 300V166c0-34 36-48 68-74 32 26 68 40 68 74v134z" fill="#15735A"/><path d="M52 300V176c0-26 26-36 48-55 22 19 48 29 48 55v124z" fill="#F6E4B4"/><path d="M100 121v30" stroke="#8A5A1E" stroke-width="2.200"/><circle cx="100" cy="176" r="31" fill="#F0AE4B" opacity=".42"/><path d="M90 151h20l-3 9c8 4 11 10 11 17 0 10-8 17-18 17s-18-7-18-17c0-7 3-13 11-17z" fill="#B7662A"/><path d="M100 164c6 7 8 11 8 15a8 8 0 0 1-16 0c0-4 2-8 8-15z" fill="#FFE6A8"/><path d="M58 300l14-66h56l14 66z" fill="#8F2B33"/><path d="M70 296l10-54h40l10 54z" fill="none" stroke="#F6E4B4" stroke-width="2.600"/><path d="M84 294l5-28c3-8 8-11 11-13 3 2 8 5 11 13l5 28z" fill="#B7424A"/>'+yz(['Namaz'],22,46,'#F6E4B4',{p:29})+yz(['Suffe'],178,45,'#F6E4B4',{p:12.5,k:600,a:'end'})}],
  oruc:['Oruç','#2B2A63',function(){return '<path d="M0 0h200v300H0z" fill="#2B2A63"/><path d="M0 120q100-26 200 0v180H0z" fill="#6D3B74"/><path d="M0 154q100-22 200 0v146H0z" fill="#C65F63"/><path d="M0 184q100-16 200 0v116H0z" fill="#F3A765"/><path d="M151 34a27 27 0 1 0 22 41 23 23 0 0 1-22-41z" fill="#FBE9C0"/><path d="M0 214h30v-10h16v10h12c0-20 14-26 22-34 8 8 22 14 22 34h14v-62l5-12 5 12v62h20v-14h20v14h34v40H0z" fill="#1B1A3F"/><path d="M0 240h200v60H0z" fill="#121130"/><ellipse cx="70" cy="238" rx="12" ry="8" fill="#6B3218"/><ellipse cx="90" cy="236" rx="12" ry="8" fill="#7E3C1C"/><ellipse cx="54" cy="241" rx="11" ry="8" fill="#7E3C1C"/><ellipse cx="80" cy="228" rx="12" ry="8" fill="#8E4822"/><path d="M36 241h70c0 22-13 32-35 32s-35-10-35-32z" fill="#F4E9D2"/><path d="M39 252q32 8 64 0" stroke="#2B6CB0" stroke-width="3" fill="none"/><path d="M132 222h32l-4 50h-24z" fill="#fff" opacity=".28"/><path d="m133.500 236h29l-3 34h-23z" fill="#9FDCEB" opacity=".75"/>'+yz(['Oruç'],22,46,'#FBE9C0',{p:29})+suf('#FBE9C0',178,'end')}],
  zekat:['Zekât','#E3A835',function(){return '<path d="M0 0h200v300H0z" fill="#E3A835"/><circle cx="58" cy="128" r="40" fill="#F4C862"/>'+basak(34,142,1.05,-7,'#8A5516','#6B3F0D')+basak(64,120,1.200,-3,'#9C6219','#6B3F0D')+basak(94,134,1.100,3,'#8A5516','#6B3F0D')+basak(150,108,1.280,15,'#FFF6DF','#FFF6DF')+'<path d="M0 262q54-22 104-6t96-4v48H0z" fill="#6B3F0D"/>'+yz(['Zekât'],22,46,'#4A2A06',{p:29})+suf('#F4DDA6')}],
  mekke:['Mekke Yılları','#1B2C57',function(){return '<path d="M0 0h200v300H0z" fill="#1B2C57"/>'+[[30,92,1.6],[58,112,1.1],[96,86,1.4],[150,120,1.2],[176,84,1.7],[120,104,1],[20,130,1.1],[82,134,1.2]].map(function(s){return '<circle cx="'+s[0]+'" cy="'+s[1]+'" r="'+s[2]+'" fill="#fff"/>'}).join('')+'<circle cx="146" cy="104" r="15" fill="#F6E2AE"/><path d="M0 190l34-34 26 20 38-46 34 38 30-26 38 40v118H0z" fill="#4A5689"/><path d="M0 218l42-34 30 22 36-34 40 38 24-16 28 22v84H0z" fill="#8C6470"/><path d="M0 244q40-34 84-12t116-8v76H0z" fill="#C98F5B"/><path d="M0 268q60-26 116-6t84-6v44H0z" fill="#9A6236"/><path d="M96 300c-6-16 30-22 26-34s-34-10-30-24 26-10 22-24" fill="none" stroke="#F4DDAE" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>'+yz(['Mekke','Yılları'],22,44,'#F6E2AE')+suf('#F6E2AE')}],
  medine:['Medine Yılları','#F3D49A',function(){return '<path d="M0 0h200v300H0z" fill="#F3D49A"/><circle cx="146" cy="128" r="27" fill="#EE9C3F"/><path d="M0 206q100-24 200 0v94H0z" fill="#DDA862"/><path d="M92 244v-36h44v-12h38v48z" fill="#B9733C"/><path d="M106 244v-14a7 7 0 0 1 14 0v14zM148 244v-22a8 8 0 0 1 16 0v22z" fill="#5E3315"/><path d="M92 208h44M136 196h38" stroke="#D3935A" stroke-width="4"/>'+hurma(44,250,1.120)+hurma(84,262,.780)+hurma(182,258,.860)+'<path d="M0 246q70-14 200 6v48H0z" fill="#B97F3E"/>'+yz(['Medine','Yılları'],22,44,'#5E3315')+suf('#FBEBCB')}],
  meclis:['Meclis Adabı','#6B2737',function(){return '<path d="M0 0h200v300H0z" fill="#6B2737"/><circle cx="104" cy="182" r="86" fill="#7E3344"/><circle cx="104" cy="182" r="86" fill="none" stroke="#E9C98A" stroke-width="2" stroke-dasharray="2 7"/>'+dongu(8,function(i){return '<g transform="rotate('+i*45+' 104 182)"><rect x="84" y="100" width="40" height="28" rx="11" fill="'+['#0E6C7A','#F0AE4B','#F4E3C0','#C2562F'][i%4]+'"/><path d="M92 114h24" stroke="#000" opacity=".16" stroke-width="2.600" stroke-linecap="round"/></g>'})+'<circle cx="104" cy="182" r="37" fill="#D9A760"/><circle cx="104" cy="182" r="30" fill="none" stroke="#A87432" stroke-width="2"/>'+dongu(6,function(i){return '<g transform="rotate('+(i*60+12)+' 104 182)"><circle cx="104" cy="160" r="6.400" fill="#FBF1DC"/><circle cx="104" cy="160" r="4.200" fill="#B3361C"/></g>'})+'<circle cx="104" cy="182" r="7" fill="#FBF1DC"/>'+yz(['Meclis','Adabı'],22,44,'#F4E3C0')+suf('#F4E3C0')}],
  soz:['Söz Söyleme Adabı','#F2E7D0',function(){return '<path d="M0 0h200v300H0z" fill="#F2E7D0"/><path d="M22 246c22-26 38 12 58-8s10-44-10-38-14 44 18 40 34-52 60-50" fill="none" stroke="#0B4A3A" stroke-width="7" stroke-linecap="round"/><g transform="translate(147 191) rotate(33)"><path d="M0 0l-9-24 2-96h14l2 96z" fill="#A8672C"/><path d="M-9-24 0 0l9-24c-6-5-12-5-18 0z" fill="#5E3315"/><path d="M0-3v-17" stroke="#F2E7D0" stroke-width="1.600"/><path d="M-7-62H7M-7-100H7" stroke="#7A4617" stroke-width="3"/><path d="M3-30l1-88" stroke="#D49A5C" stroke-width="2.600"/></g><circle cx="36" cy="266" r="4.500" fill="#0B4A3A"/><circle cx="50" cy="271" r="2.600" fill="#0B4A3A"/>'+yz(['Söz','Söyleme','Adabı'],22,44,'#0B4A3A')+suf('#0B4A3A',178,'end')}],
  sizma:['Sızma Testi Temelleri','#0C1B2E',function(){return '<path d="M0 0h200v300H0z" fill="#0C1B2E"/><g fill="none" stroke="#33658F" stroke-width="7" transform="rotate(-18 104 190)">'+[[24,130,20],[40,214,36],[56,300,50],[72,400,50]].map(function(r,i){var C=2*Math.PI*r[0];return '<circle cx="104" cy="190" r="'+r[0]+'" stroke-dasharray="'+(C-r[2])+' '+r[2]+'" transform="rotate('+[0,140,250,70][i]+' 104 190)"/>'}).join('')+'<path d="M104 166v-14M128 190h13M64 200l-14 4M104 246v13"/></g><path d="M196 252c-12 6-20 2-30-6M166 246C184 214 178 162 140 142c-14-7-24-8-36-8" fill="none" stroke="#F0AE4B" stroke-width="4.500" stroke-linecap="round" stroke-dasharray=".1 9"/><path d="M104 134c-30 0-48 26-48 56 0 14 6 26 16 34" fill="none" stroke="#F0AE4B" stroke-width="4.500" stroke-linecap="round" stroke-dasharray=".1 9"/><path d="M72 224c12-6 12-18 24-26" fill="none" stroke="#F0AE4B" stroke-width="4.500" stroke-linecap="round" stroke-dasharray=".1 9"/><rect x="92" y="186" width="24" height="19" rx="5" fill="#F0AE4B"/><path d="M97 186v-6a7 7 0 0 1 14 0v6" fill="none" stroke="#F0AE4B" stroke-width="4"/><circle cx="104" cy="195" r="3" fill="#0C1B2E"/>'+yz(['Sızma Testi','Temelleri'],22,44,'#EAF2FA')+suf('#EAF2FA')}],
  sifre:['Güçlü Şifre, Sağlam Kasa','#1FA97F',function(){return '<path d="M0 0h200v300H0z" fill="#1FA97F"/><path d="M118 148a46 46 0 0 1 26 84l14 78H78l14-78a46 46 0 0 1 26-84z" fill="#0B5947"/><g transform="translate(86 176) rotate(38)"><path d="M0-9h102v18H86v20H72V9h-9v14H49V9H0z" fill="#C9973F" transform="translate(4 5)" opacity=".5"/><path d="M0-9h102v18H86v20H72V9h-9v14H49V9H0z" fill="#F8E5B0"/>'+dongu(8,function(i){return '<circle cx="'+(-18+27*Math.cos(i*Math.PI/4)).toFixed(1)+'" cy="'+(27*Math.sin(i*Math.PI/4)).toFixed(1)+'" r="12" fill="#F8E5B0"/>'})+'<circle cx="-18" cy="0" r="27" fill="#F8E5B0"/><path transform="rotate(-38 -18 0)" d="M-12-16a17 17 0 1 0 14 23 14 14 0 0 1-14-23z" fill="#1FA97F"/></g>'+yz(['Güçlü Şifre','Sağlam Kasa'],22,44,'#06291F')+suf('#06291F')}],
  termux:['Termux ve Python','#10241D',function(){var s=[[0,34,'#F0AE4B'],[40,50,'#EAF4F0'],[14,58,'#58D9AE'],[78,20,'#EAF4F0'],[14,30,'#EAF4F0'],[50,46,'#74CBE8'],[28,62,'#58D9AE'],[28,38,'#F0AE4B'],[72,24,'#EAF4F0'],[0,46,'#74CBE8']];return '<path d="M0 0h200v300H0z" fill="#10241D"/><g transform="translate(18 0)"><rect x="46" y="112" width="120" height="196" rx="18" fill="#1A3A30"/><rect x="46" y="112" width="120" height="196" rx="18" fill="none" stroke="#58D9AE" stroke-width="5"/><path d="M94 122h24" stroke="#58D9AE" stroke-width="4" stroke-linecap="round"/><g transform="translate(60 144)">'+[[0,0],[1,0],[2,1],[3,1],[4,2],[5,2],[6,3],[7,4],[8,4],[9,5]].map(function(a){var r=s[a[0]];return '<rect x="'+r[0]*.9+'" y="'+a[1]*17+'" width="'+r[1]*.9+'" height="8" rx="4" fill="'+r[2]+'"/>'}).join('')+'<path d="m0 110 9 8-9 8" fill="none" stroke="#F0AE4B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 128h22" stroke="#F0AE4B" stroke-width="5" stroke-linecap="round"/></g></g>'+yz(['Termux','ve Python'],22,44,'#EAF4F0')+suf('#EAF4F0')}],
  git:['Git ile Çalışmak','#EFE4CC',function(){return '<path d="M0 0h200v300H0z" fill="#EFE4CC"/><path d="M0 262q100-20 200 0v38H0z" fill="#1E7A5E"/><g fill="none" stroke="#0B5947" stroke-width="8" stroke-linecap="round"><path d="M100 272V112"/><path d="M100 236c0-22-46-14-46-42v-24"/><path d="M100 214c0-22 48-12 48-40v-32"/><path d="M54 188c0-16-24-12-24-30" stroke-width="6"/><path d="M148 170c0-14 24-10 24-28" stroke-width="6"/><path d="M100 168c0-16-26-12-26-32" stroke-width="6"/></g>'+[[100,112,'#C5352F'],[100,168,'#F0AE4B'],[100,214,'#EFE4CC'],[100,240,'#EFE4CC'],[54,168,'#1E4FA3'],[30,156,'#F0AE4B'],[148,140,'#C5352F'],[172,140,'#1E4FA3'],[74,134,'#1E4FA3'],[54,192,'#EFE4CC'],[148,172,'#EFE4CC']].map(function(n){return '<circle cx="'+n[0]+'" cy="'+n[1]+'" r="10" fill="'+n[2]+'" stroke="#0B5947" stroke-width="4"/>'}).join('')+yz(['Git ile','Çalışmak'],22,44,'#0B4A3A')+suf('#EFE4CC')}],
  ag:['Ağ Güvenliği Protokolleri','#A63D2F',function(){return '<path d="M0 0h200v300H0z" fill="#A63D2F"/><path d="M0 214q50-16 100 0t100 0v86H0z" fill="#0A4F5A"/><path d="M0 238q50-14 100 0t100 0v62H0z" fill="#083F48"/><g fill="none" stroke="#F4E3C0" stroke-width="3">'+dongu(6,function(i){var y=104+i*25;return '<path d="M'+(20+i*3)+' '+y+'q82 '+(16+i*5)+' '+(162-i*6)+' 0"/>'})+dongu(7,function(i){return '<path d="M'+(22+i*26)+' '+(104+Math.sin(i*Math.PI/6)*9)+'Q'+(34+i*22)+' 180 '+(52+i*16)+' '+(246+Math.sin(i*Math.PI/6)*16)+'"/>'})+'</g><path d="M14 102h174" stroke="#8A5516" stroke-width="7" stroke-linecap="round"/>'+dongu(7,function(i){return '<circle cx="'+(22+i*26)+'" cy="102" r="7" fill="#F0AE4B"/>'})+'<path d="M84 196v-13a17 17 0 0 1 34 0v13" fill="none" stroke="#F8E5B0" stroke-width="8"/><rect x="74" y="194" width="54" height="42" rx="10" fill="#F8E5B0"/><circle cx="101" cy="211" r="6" fill="#A63D2F"/><path d="M101 214v11" stroke="#A63D2F" stroke-width="5" stroke-linecap="round"/>'+yz(['Ağ Güvenliği','Protokolleri'],22,44,'#F8E5B0',{p:23})+suf('#F8E5B0')}],
  mobil:['React Native İle Mobil Geliştirme','#4B3A86',function(){return '<path d="M0 0h200v300H0z" fill="#4B3A86"/><path d="M0 262h200v38H0z" fill="#33265F"/><g transform="translate(0 14)"><rect x="52" y="112" width="104" height="172" rx="17" fill="#221A42"/><rect x="60" y="122" width="88" height="152" rx="10" fill="#F4EEFF"/><rect x="68" y="236" width="72" height="28" rx="6" fill="#4FD6AA"/><rect x="68" y="202" width="33" height="28" rx="6" fill="#F0AE4B"/><rect x="107" y="202" width="33" height="28" rx="6" fill="#74CBE8"/><rect x="68" y="168" width="72" height="28" rx="6" fill="#C9A8EC"/></g><path d="M36 128h96" stroke="#F0AE4B" stroke-width="5" stroke-linecap="round"/><path d="M36 128v142" stroke="#F0AE4B" stroke-width="7"/><path d="m36 156 28-28M36 186h-9M36 216h-9M36 246h-9" stroke="#F0AE4B" stroke-width="4" stroke-linecap="round"/><path d="M118 128v12" stroke="#F8E5B0" stroke-width="3"/><rect x="88" y="140" width="60" height="25" rx="6" fill="#E0707A" transform="rotate(-6 118 152)"/>'+yz(['React Native','İle Mobil','Geliştirme'],22,40,'#F4EEFF',{p:22})+suf('#F4EEFF')}]};
  /* eslint-enable */

  // Çizimi olmayan ders için rafına göre kapak: [zemin, yazı rengi, çizim]
  var GENEL = {
    siber: ['#17375E', '#EAF2FA', '<path d="M100 122 158 144v44c0 40-24 66-58 80-34-14-58-40-58-80v-44z" fill="#2F5F94"/><path d="M100 140 142 156v33c0 29-17 48-42 59z" fill="#74CBE8"/><path d="M100 140 58 156v33c0 29 17 48 42 59z" fill="#A9DDF0"/><circle cx="100" cy="186" r="11" fill="#17375E"/><path d="M100 188v24" stroke="#17375E" stroke-width="9" stroke-linecap="round"/>'],
    yazilim: ['#10241D', '#EAF4F0', '<path d="M0 252h200v48H0z" fill="#1A3A30"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="15"><path d="m72 150-38 38 38 38" stroke="#58D9AE"/><path d="m128 150 38 38-38 38" stroke="#74CBE8"/><path d="m114 134-28 108" stroke="#F0AE4B"/></g>'],
    adap: ['#6B2737', '#F4E3C0', '<circle cx="100" cy="196" r="74" fill="#7E3344"/><ellipse cx="100" cy="252" rx="60" ry="13" fill="#D9A760"/><path d="M70 142h60c-3 17-13 24-13 38 0 13 10 19 10 38 0 20-10 28-27 28s-27-8-27-28c0-19 10-25 10-38 0-14-10-21-13-38z" fill="#F4E3C0"/><path d="M74 158h52c-4 9-9 14-9 22 0 13 10 19 10 38 0 20-10 28-27 28s-27-8-27-28c0-19 10-25 10-38 0-8-5-13-9-22z" fill="#C2562F"/>'],
    ilmihal: ['#0B4A3A', '#F6E4B4', '<path d="M28 300V180c0-40 40-54 72-82 32 28 72 42 72 82v120z" fill="#15735A"/><path d="M50 300V188c0-28 28-38 50-58 22 20 50 30 50 58v112z" fill="#F6E4B4"/><path d="M100 176c-14-10-32-11-46-7v62c14-4 32-3 46 7 14-10 32-11 46-7v-62c-14-4-32-3-46 7z" fill="#0E6C7A"/><path d="M100 176v62" stroke="#F6E4B4" stroke-width="4"/>'],
    siyer: ['#1B2C57', '#F6E2AE', '<circle cx="146" cy="124" r="17" fill="#F6E2AE"/><path d="M0 206q62-40 122-10t78-8v112H0z" fill="#C98F5B"/><path d="M0 244q70-34 126-6t74-4v66H0z" fill="#9A6236"/><path d="M52 216c10-16 30-20 46-28" stroke="#F4DDAE" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10" fill="none"/>'],
    diger: ['#5E3F1C', '#F8E5B0', '<path d="M100 164c-20-16-46-18-72-12v92c26-6 52-4 72 12 20-16 46-18 72-12v-92c-26-6-52-4-72 12z" fill="#F8E5B0"/><path d="M100 164v92" stroke="#B9833F" stroke-width="5"/><path d="M44 176q22-3 40 8M44 198q22-3 40 8M156 176q-22-3-40 8M156 198q-22-3-40 8" stroke="#C9A05A" stroke-width="5" stroke-linecap="round" fill="none"/>']
  };
  var KAT = [['ilmihal', 'İlmihal'], ['siyer', 'Siyer'], ['adap', 'Adap'], ['siber', 'Siber güvenlik'], ['yazilim', 'Yazılım'], ['diger', 'Diğer kitaplar']];
  E.SUFFE_KAT = { siber: 'Siber Güvenlik', yazilim: 'Yazılım', adap: 'Adap', ilmihal: 'İlmihal', siyer: 'Siyer' };
  function duz(s) { return String(s || '').toLocaleLowerCase('tr').replace(/[^\p{L}\d]+/gu, ' ').trim(); }
  var ADLAR = {}; Object.keys(K).forEach(function (k) { ADLAR[duz(K[k][0])] = K[k]; });
  function rafi(d) { return GENEL[d.kategori] ? d.kategori : 'diger'; }

  function adYaz(ad, renk) {                 // başlığı kapağa sığdırır: en çok 4 satır
    var s = [], p = 24, uzun, soz = String(ad || '').trim().split(/\s+/);
    uzun = Math.max.apply(0, soz.map(function (x) { return x.length; }));
    p = Math.max(14, Math.min(24, Math.floor(158 / (Math.max(uzun, 9) * .6))));
    var sig = Math.floor(158 / (p * .58));
    soz.forEach(function (x) { if (s.length && (s[s.length - 1] + ' ' + x).length <= sig) s[s.length - 1] += ' ' + x; else s.push(x); });
    if (s.length > 4) { s.length = 4; s[3] = s[3].slice(0, sig - 1) + '…'; }
    return yz(s.map(function (x) { return esc(x.length > sig + 6 ? x.slice(0, sig + 5) + '…' : x); }), 22, 44, renk, { p: p });
  }
  E.kitapKapagi = function (d) {
    var k = ADLAR[duz(d.baslik)], g = GENEL[rafi(d)];
    return '<span class="kt-k"><svg viewBox="0 0 200 300" aria-hidden="true">' +
      (k ? k[2]() : '<path d="M0 0h200v300H0z" fill="' + g[0] + '"/>' + g[2] + adYaz(d.baslik, g[1]) + suf(g[1])) + B + '</svg></span>';
  };
  function zemin(d) { var k = ADLAR[duz(d.baslik)], r = k ? k[1] : GENEL[rafi(d)][0]; return /^#[EF]/.test(r) ? '#5E3F1C' : r; }

  function yuzdesi(d) { return Math.max(0, Math.min(100, Math.round(+d.yuzde || 0))); }
  function durum(d) {
    var y = yuzdesi(d);
    return !d.sure_dk ? ['Hazırlanıyor', ''] : y >= 100 ? ['Tamamlandı', 'v'] : y > 0 ? ['Yüzde ' + y + ' okundu', 'v'] : [d.sure_dk + ' dk okuma', 'v'];
  }

  // Konu adı kitapların arkasında büyük durur; uzun ad ekrana sığacak kadar küçülür
  function rafAdi(ad) { return '<h3 style="--n:' + Math.max(8, ad.length) + '">' + esc(ad) + '</h3>'; }
  function ayrac(d) { var y = d.sure_dk ? yuzdesi(d) : 0; return y ? '<span class="kt-ayrac" aria-hidden="true">' + (y >= 100 ? ikon('check') : y) + '</span>' : ''; }

  // ---------- Kütüphane ekranı ----------
  E.kitaplik = function (g) {
    var soz = '';
    g.innerHTML = '<div class="kt-bas"><h2>Suffe</h2><button data-kt-ara aria-label="Kitap ara" aria-expanded="false">' + ikon('magnify') + '</button></div>' +
      '<label class="kt-ara" hidden>' + ikon('magnify') + '<input type="search" enterkeyhint="search" autocomplete="off" maxlength="60" aria-label="Kitap ara" placeholder="Kitap ara"></label>' +
      '<div id="suffe-liste"><div class="yukleniyor"><div class="cark"></div></div></div>';
    var ara = E.$('.kt-ara', g), dgm = E.$('[data-kt-ara]', g), giris = E.$('input', ara);
    dgm.onclick = function () {
      ara.hidden = !ara.hidden; dgm.innerHTML = ikon(ara.hidden ? 'magnify' : 'close');
      dgm.setAttribute('aria-expanded', String(!ara.hidden)); dgm.setAttribute('aria-label', ara.hidden ? 'Kitap ara' : 'Aramayı kapat');
      if (ara.hidden) { if (soz) { giris.value = soz = ''; ciz(); } } else giris.focus({ preventScroll: true });
    };
    giris.oninput = function () { soz = duz(giris.value); ciz(); };
    giris.onkeydown = function (o) { if (o.key === 'Enter') giris.blur(); };
    function ciz() {
      var l = E.veri.suffe || [], liste = E.$('#suffe-liste'), imza = JSON.stringify([soz, l]);
      if (!liste || !g.contains(liste) || liste._imza === imza) return;
      liste._imza = imza;
      var yarim = soz ? null : l.filter(function (d) { return d.sure_dk && d.yuzde > 0 && d.yuzde < 100; })[0], konum = {};
      E.$$('.kt-raf[data-raf]', liste).forEach(function (r) { konum[r.dataset.raf] = r.children[1].scrollLeft; });
      var suz = soz ? l.filter(function (d) { return duz(d.baslik + ' ' + (E.SUFFE_KAT[d.kategori] || '')).indexOf(soz) >= 0; }) : l;
      liste.innerHTML = (yarim ? '<section class="kt-raf kt-son">' + rafAdi('Devam') + '<button class="kt-devam" data-is="ders-ac" data-id="' + esc(yarim.id) + '">' + E.kitapKapagi(yarim) + '<span><small>Kaldığın yer</small><b>' + esc(yarim.baslik) +
          '</b><u><i style="width:' + yuzdesi(yarim) + '%"></i></u><em>Okumaya devam et</em></span></button><i class="kt-tahta"></i></section>' : '') +
        KAT.map(function (r) {
          var k = suz.filter(function (d) { return rafi(d) === r[0]; });
          return !k.length ? '' : '<section class="kt-raf" data-raf="' + r[0] + '">' + rafAdi(r[1]) + '<div>' + k.map(function (d) {
            var s = durum(d);
            return '<button class="ders' + (s[1] ? '' : ' yok') + '" data-is="ders-ac" data-id="' + esc(d.id) + '" aria-label="' + esc(d.baslik) + ', ' + s[0] + '">' + E.kitapKapagi(d) + ayrac(d) + '</button>';
          }).join('') + '</div><i class="kt-tahta"></i></section>';
        }).join('') + (suz.length ? '' : '<div class="bos-not">' + (soz ? 'Bu isimde kitap yok. Başka bir kelime dene.' : 'Kütüphanede henüz kitap yok.') + '</div>');
      E.$$('.kt-raf[data-raf]', liste).forEach(function (r) { r.children[1].scrollLeft = konum[r.dataset.raf] || 0; });
    }
    E._suffeCiz = ciz;
    return ciz;
  };

  // ---------- Kitabın açılış sayfası ----------
  E.kitapSayfa = function (id) {
    function kayit() { return (E.veri.suffe || []).filter(function (d) { return d.id === id; })[0]; }
    var d = kayit(), metin = null, sayfa;
    if (!d) return E.dersSayfa(id);
    function govde() {
      if (!sayfa) return;
      d = kayit() || d;
      var y = yuzdesi(d), hazir = !!d.sure_dk, bas = metin === null ? [] : (metin.split(/^```.*$/m).filter(function (_, i) { return i % 2 === 0; }).join('\n').match(/^##+\s+.+$/gm) || []).map(function (x) { return x.replace(/^##+\s+/, '').trim(); });
      E.$('.kt-ic', sayfa).innerHTML = '<h2>' + esc(d.baslik) + '</h2>' + (d.ozet || !hazir ? '<p>' + (hazir || d.ozet ? esc(d.ozet) : 'Bu kitabın metni hazırlanıyor.') + '</p>' : '') +
        '<button class="kt-oku" data-kt-oku' + (hazir ? '>' + (y >= 100 ? 'Yeniden oku' : y > 0 ? 'Devam et, yüzde ' + y : 'Oku, ' + d.sure_dk + ' dk') : ' disabled>Hazırlanıyor') + '</button>' +
        (bas.length > 1 ? '<ol>' + bas.map(function (b, i) { return '<li><button data-kt-bolum="' + i + '">' + esc(b) + ikon('chevron-right') + '</button></li>'; }).join('') + '</ol>' : '');
    }
    E.sayfaAc({
      ad: 'kitap',
      html: '<div class="kt-sy"><div class="kt-ust"><button class="ikb" data-is="geri" aria-label="Geri">' + ikon('arrow-left') + '</button>' + E.kitapKapagi(d) + '</div><div class="kt-ic"></div></div>',
      kur: function (el) {
        sayfa = el; el.style.setProperty('--kt', zemin(d)); govde();
        el.addEventListener('click', function (o) {
          var b = o.target.closest('[data-kt-bolum]');
          if (b) E.dersSayfa(id, +b.dataset.ktBolum); else if (o.target.closest('[data-kt-oku]')) E.dersSayfa(id);
        });
        if (d.sure_dk) E.rpc(E.misafir ? 'misafir_ders' : 'ders_getir', { p_id: id }).then(function (t) { if (t && el.isConnected) { metin = String(t.icerik || ''); govde(); } }).catch(function () { /* bölümler görünmez, okuma sayfası hatayı söyler */ });
      },
      donunce: govde,
      kapaninca: function () { sayfa = null; if (E.ekran === 'suffe' && E._suffeCiz && E.$('#suffe-liste')) E._suffeCiz(); }
    });
  };
})(window.E);
