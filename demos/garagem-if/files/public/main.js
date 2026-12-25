const API_URL="/api",sidebar=document.getElementById("sidebar"),collapseBtn=document.getElementById("collapseBtn"),themeToggle=document.getElementById("themeToggle"),themeSwitch=themeToggle.querySelector(".switch"),mainNav=document.getElementById("mainNav"),navBtns=[...mainNav.querySelectorAll("button[data-view]")],views={garage:document.getElementById("viewGarage"),dashboard:document.getElementById("viewDashboard"),compare:document.getElementById("viewCompare"),add:document.getElementById("viewAdd"),schedules:document.getElementById("viewSchedules"),realtime:document.getElementById("viewRealtime"),history:document.getElementById("viewHistory")},vehiclesGrid=document.getElementById("vehiclesGrid"),compareSelector=document.getElementById("compareSelector"),compareBtn=document.getElementById("compareBtn"),compareResults=document.getElementById("compareResults"),vehicleForm=document.getElementById("vehicleForm"),modalOverlay=document.getElementById("modalOverlay"),modalClose=document.getElementById("modalClose"),modalContent=document.getElementById("modalContent"),toastContainer=document.getElementById("toastContainer");let vehiclesData=[],selectedForCompare=new Set,maintReportData=null;document.addEventListener("DOMContentLoaded",()=>{lucide.createIcons(),localStorage.getItem("theme")==="dark"&&(document.body.classList.add("dark"),themeSwitch.classList.add("on"),themeToggle.setAttribute("aria-pressed","true")),setupEventListeners(),loadVehicles()});function setupEventListeners(){collapseBtn.addEventListener("click",()=>{sidebar.classList.toggle("collapsed")}),themeToggle.addEventListener("click",()=>{const e=document.body.classList.toggle("dark");themeSwitch.classList.toggle("on",e),themeToggle.setAttribute("aria-pressed",e),localStorage.setItem("theme",e?"dark":"light")}),navBtns.forEach(e=>{e.addEventListener("click",()=>{navBtns.forEach(n=>n.classList.remove("active")),e.classList.add("active");const t=navBtns.filter(n=>n.closest("li").style.display!=="none"),i=t.includes(e)?e:t.find(n=>n.dataset.view==="garage");mainNav.style.setProperty("--active-row",t.indexOf(i));const a=e.dataset.view;Object.values(views).forEach(n=>n.classList.remove("active")),views[a]&&views[a].classList.add("active"),a==="compare"&&renderCompareSelector(),a==="dashboard"&&loadDashboard(),a==="schedules"&&loadSchedules(),a==="realtime"&&loadRealtime(),a==="history"&&loadHistory()})}),document.getElementById("searchInput")?.addEventListener("input",e=>{const t=e.target.value.toLowerCase();vehiclesGrid.querySelectorAll(".vehicle-card").forEach(a=>{const n=a.textContent.toLowerCase();a.style.display=n.includes(t)?"block":"none"})}),modalClose.addEventListener("click",closeModal),modalOverlay.addEventListener("click",e=>{e.target===modalOverlay&&closeModal()}),document.addEventListener("keydown",e=>{e.key==="Escape"&&closeModal()}),document.addEventListener("click",e=>{!e.target.closest(".card-menu")&&!e.target.closest(".card-menu-btn")&&closeCardMenus()}),vehicleForm.addEventListener("submit",handleAddVehicle),compareBtn.addEventListener("click",runComparison)}async function fetchAPI(e,t={}){try{const i=await fetch(`${API_URL}${e}`,{...t,headers:{"Content-Type":"application/json",...t.headers||{}}}),a=await i.json();if(!i.ok)throw new Error(a.error||"Erro na requisi\xE7\xE3o");return a}catch(i){throw showToast(i.message,"error"),i}}function showToast(e,t="success"){const i=document.createElement("div");i.className=`toast ${t}`,i.innerHTML=`
    <i data-lucide="${t==="success"?"check-circle":"alert-circle"}"></i>
    <span>${e}</span>
  `,toastContainer.appendChild(i),lucide.createIcons({root:i}),setTimeout(()=>{i.style.opacity="0",i.style.transform="translateX(40px)",setTimeout(()=>i.remove(),400)},3e3)}function moeda(e){return e=+e||0,"R$ "+e.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}const DEP_RATES={carro:.1,caminhonete:.08,van:.08,\u00F4nibus:.07};function calcFinance(e){const t=+e.purchase_value||0,i=e.purchase_date,a={has_value:t>0,purchase_value:t,purchase_date:i||null,years_owned:0,estimated_value:0,value_lost:0,depreciation_pct:0,retained_pct:0};if(t>0&&i){const n=new Date(i+"T00:00:00").getTime(),s=Math.max(0,(Date.now()-n)/(365.25*864e5)),o=DEP_RATES[e.type]||.08,c=Math.max(1-o*s,.25),p=t*c;a.years_owned=+s.toFixed(1),a.estimated_value=+p.toFixed(2),a.value_lost=+(t-p).toFixed(2),a.depreciation_pct=+((1-c)*100).toFixed(1),a.retained_pct=+(p/t*100).toFixed(1)}return a}async function loadVehicles(){vehiclesGrid.innerHTML=`
    <div class="skeleton-card loading-skeleton"></div>
    <div class="skeleton-card loading-skeleton"></div>
    <div class="skeleton-card loading-skeleton"></div>
  `;try{vehiclesData=await fetchAPI("/vehicles"),renderVehicles(),updateStats()}catch{vehiclesGrid.innerHTML='<div class="no-records">Erro ao carregar ve\xEDculos</div>'}}function renderVehicles(){if(vehiclesGrid.innerHTML="",!vehiclesData.length){vehiclesGrid.innerHTML=`
      <div class="no-records">
        <i data-lucide="car"></i>
        <p>Nenhum ve\xEDculo cadastrado.</p>
      </div>
    `,lucide.createIcons();return}vehiclesData.forEach(e=>{const t=document.createElement("div");t.className="vehicle-card",t.onclick=()=>openVehicleModal(e.id);const i={dispon\u00EDvel:{cls:"available",text:"Dispon\xEDvel"},"em uso":{cls:"in-use",text:"Em Uso"},manuten\u00E7\u00E3o:{cls:"maintenance",text:"Manuten\xE7\xE3o"}},a=i[e.status]||i.dispon\u00EDvel,n=e.maintenance_due>0?`<div class="card-alert" title="${e.maintenance_due} manuten\xE7\xE3o(\xF5es) vencida(s)">
           <i data-lucide="alert-triangle"></i> ${e.maintenance_due}
         </div>`:"",s=e.audit_open>0?`<div class="card-badge card-badge-audit" title="Em empr\xE9stimo">
           <i data-lucide="clipboard-list"></i> TEV
         </div>`:"";t.innerHTML=`
      <div class="card-image">
        <img src="${e.photo||"/images/default.svg"}" alt="${e.name}" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMjQgMjQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2NjYyIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwb2x5Z29uIHBvaW50cz0iMTQgMiAxOCA2IDcgMTcgMyAxNyAzIDEzIDE0IDIiPjwvcG9seWdvbj48L3N2Zz4='">
        <div class="card-status ${a.cls}">
          <div class="card-status-dot"></div>
          ${a.text}
        </div>
        ${n}${s}
      </div>
      <button type="button" class="card-menu-btn" title="A\xE7\xF5es" onclick="event.stopPropagation();cardMenuToggle(event, ${e.id})">
        <i data-lucide="ellipsis"></i>
      </button>
      <div class="card-menu" id="cardMenu-${e.id}" onclick="event.stopPropagation()">
        ${cardMenuMain(e.id)}
      </div>
      <div class="card-body" style="padding: 20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 8px;">
          <h3 class="card-name" style="font-size: 18px; font-weight: 800; line-height: 1.2; margin: 0; color: var(--text);">${e.name}</h3>
          <span style="font-size: 12px; font-weight: 700; color: var(--text-muted); background: var(--bg); padding: 4px 8px; border-radius: 6px;">${e.year||"\u2014"}</span>
        </div>
        <div class="card-info" style="display:flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap;">
          <span class="card-tag" style="background: var(--surface); border: 1px solid var(--border); padding: 4px 10px; font-weight: 700;"><i data-lucide="hash" style="width:14px;height:14px;color:var(--primary)"></i> ${e.plate}</span>
          <span class="card-tag" style="background: var(--surface); border: 1px solid var(--border); padding: 4px 10px;"><i data-lucide="tag" style="width:14px;height:14px;color:var(--muted)"></i> ${e.code}</span>
        </div>
        <div style="height: 1px; background: var(--divider); margin-bottom: 16px; width: 100%;"></div>
        <div class="card-metrics" style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: var(--bg); padding: 12px; border-radius: 12px;">
          <div class="card-metric" title="Quilometragem" style="display:flex; flex-direction:column; gap:4px; align-items:flex-start;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:800; text-transform:uppercase; display:flex; align-items:center; gap:4px;">
              <i data-lucide="map" style="width:12px;height:12px;"></i> KM Atual
            </div>
            <span style="font-size:14px; color:var(--text);"><strong>${e.current_km.toLocaleString("pt-BR")}</strong> km</span>
          </div>
          <div class="card-metric" title="Consumo M\xE9dio" style="display:flex; flex-direction:column; gap:4px; align-items:flex-start; border-left: 1px solid var(--border); padding-left: 12px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:800; text-transform:uppercase; display:flex; align-items:center; gap:4px;">
              <i data-lucide="fuel" style="width:12px;height:12px;"></i> M\xE9dia
            </div>
            <span style="font-size:14px; color:var(--text);"><strong>${e.avg_consumption?e.avg_consumption+" km/L":"--"}</strong></span>
          </div>
        </div>
      </div>
    `,vehiclesGrid.appendChild(t)}),lucide.createIcons({root:vehiclesGrid})}function cardMenuMain(e){return`
    <button class="card-menu-item" onclick="event.stopPropagation();showVehicleQRCode(${e})">
      <i data-lucide="qr-code"></i> Ver QR Code
    </button>
    <button class="card-menu-item" onclick="event.stopPropagation();cardMenuEdit(event, ${e})">
      <i data-lucide="pencil"></i> Editar
    </button>
    <button class="card-menu-item danger" onclick="event.stopPropagation();confirmDeleteVehicle(${e})">
      <i data-lucide="trash-2"></i> Excluir
    </button>
    <button class="card-menu-item" onclick="event.stopPropagation();cardMenuCompare(${e})">
      <i data-lucide="scale"></i> Comparar
    </button>`}async function showVehicleQRCode(e){closeCardMenus();const t=vehiclesData.find(a=>a.id===e);if(!t)return;const i=modalOverlay.querySelector(".modal");i&&i.classList.remove("cmp-table-modal"),modalOverlay.classList.add("active"),modalContent.innerHTML=`
    <div class="confirm-box" style="max-width: 440px; margin: 0 auto; text-align: center; padding: 24px 20px;">
      <div style="margin-bottom: 8px; font-size: 20px; font-weight: 800; color: var(--text);">QR Code do Ve\xEDculo</div>
      <p style="font-size: 13.5px; color: var(--text-muted); margin-bottom: 20px;">
        Aponte a c\xE2mera do aplicativo mobile para ler o c\xF3digo da frota ou imprima para fixar no ve\xEDculo.
      </p>

      <div style="background: #ffffff; padding: 18px; border-radius: 16px; border: 2px solid var(--border); display: inline-block; box-shadow: 0 4px 16px rgba(0,0,0,0.06); margin-bottom: 18px;">
        <img src="/api/vehicles/${t.id}/qr.png" alt="QR Code ${t.code}" style="width: 220px; height: 220px; display: block; border-radius: 6px;">
        <div style="margin-top: 10px; font-family: monospace; font-size: 16px; font-weight: 800; color: #111827; letter-spacing: 0.5px;">
          ${t.code}
        </div>
      </div>

      <div style="background: var(--surface); padding: 12px 16px; border-radius: 10px; border: 1px solid var(--border); margin-bottom: 22px; text-align: left; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 14px; font-weight: 700; color: var(--text);">${t.name}</div>
          <div style="font-size: 12.5px; color: var(--text-muted); font-family: monospace;">Placa: ${t.plate}</div>
        </div>
        <div class="card-status ${t.status==="dispon\xEDvel"?"available":t.status==="em uso"?"in-use":"maintenance"}" style="position: static; font-size: 12px;">
          ${t.status}
        </div>
      </div>

      <div class="inline-form-actions" style="display: flex; gap: 10px; justify-content: center;">
        <button class="btn btn-primary" id="btnPrintQR" style="display: inline-flex; align-items: center; gap: 6px;">
          <i data-lucide="printer"></i> Imprimir Etiqueta
        </button>
        <button class="btn btn-secondary" onclick="closeModal()">Fechar</button>
      </div>
    </div>
  `,lucide.createIcons({root:modalContent}),modalContent.querySelector("#btnPrintQR").addEventListener("click",()=>{printVehicleQRCode(t)})}function printVehicleQRCode(e){const t=window.open("","_blank");if(!t){showToast("Permita pop-ups para imprimir a etiqueta.","error");return}t.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Etiqueta QR Code - ${e.name} (${e.code})</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 90vh; margin: 0; background: #f3f4f6; }
    .badge-card { background: #fff; width: 340px; padding: 24px; border-radius: 16px; border: 2px dashed #9ca3af; text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .inst-header { font-size: 11px; font-weight: 800; letter-spacing: 1.5px; color: #0b7a47; text-transform: uppercase; margin-bottom: 4px; }
    .title { font-size: 18px; font-weight: 800; color: #111827; margin: 0 0 16px 0; }
    .qr-wrap { background: #fff; padding: 12px; display: inline-block; border-radius: 12px; border: 2px solid #e5e7eb; }
    .qr-img { width: 200px; height: 200px; display: block; }
    .code-txt { font-family: monospace; font-size: 18px; font-weight: 800; color: #111827; letter-spacing: 1px; margin-top: 12px; }
    .meta-box { margin-top: 16px; padding-top: 12px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-around; font-size: 13px; font-weight: 600; color: #4b5563; }
    .meta-item strong { color: #111827; display: block; font-size: 14px; }
    @media print {
      body { background: #fff; }
      .badge-card { box-shadow: none; border: 1.5px solid #000; }
    }
  </style>
</head>
<body>
  <div class="badge-card">
    <div class="inst-header">IFSULDEMINAS \u2022 Campus Muzambinho</div>
    <h2 class="title">${e.name}</h2>
    <div class="qr-wrap">
      <img class="qr-img" src="${location.origin}${location.pathname.match(/^.*?\/~\w+/)[0]}/api/vehicles/${e.id}/qr.png" alt="${e.code}">
    </div>
    <div class="code-txt">${e.code}</div>
    <div class="meta-box">
      <div class="meta-item">Placa<strong>${e.plate}</strong></div>
      <div class="meta-item">Tipo<strong style="text-transform:capitalize">${e.type}</strong></div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 350); };<\/script>
</body>
</html>`),t.document.close()}function closeCardMenus(){document.querySelectorAll(".card-menu.open").forEach(e=>e.classList.remove("open"))}function cardMenuToggle(e,t){e.stopPropagation();const i=document.getElementById("cardMenu-"+t);if(!i)return;const a=i.classList.toggle("open");closeCardMenus(),a&&(i.classList.add("open"),i.innerHTML=cardMenuMain(t),lucide.createIcons({root:i}));const n=i.closest(".vehicle-card");n&&(n.style.zIndex=a?"60":"")}function cardMenuEdit(e,t){e.stopPropagation();const i=document.getElementById("cardMenu-"+t);i&&(i.innerHTML=`
    <div class="card-menu-label">O que deseja editar?</div>
    <button class="card-menu-item" onclick="event.stopPropagation();cardEditTarget(${t}, 'info', true)"><i data-lucide="info"></i> Informa\xE7\xF5es</button>
    <button class="card-menu-item" onclick="event.stopPropagation();cardEditTarget(${t}, 'fuels')"><i data-lucide="fuel"></i> Abastecimentos</button>
    <button class="card-menu-item" onclick="event.stopPropagation();cardEditTarget(${t}, 'trips')"><i data-lucide="route"></i> Viagens</button>
    <button class="card-menu-item" onclick="event.stopPropagation();cardEditTarget(${t}, 'maintenance')"><i data-lucide="wrench"></i> Manuten\xE7\xE3o</button>
    <button class="card-menu-item" onclick="event.stopPropagation();cardEditTarget(${t}, 'audits')"><i data-lucide="clipboard-list"></i> Auditoria</button>
    <button class="card-menu-item back" onclick="event.stopPropagation();cardMenuBack(${t})"><i data-lucide="arrow-left"></i> Voltar</button>
  `,lucide.createIcons({root:i}))}function cardMenuBack(e){const t=document.getElementById("cardMenu-"+e);t&&(t.innerHTML=cardMenuMain(e),lucide.createIcons({root:t}))}function cardEditTarget(e,t,i){closeCardMenus(),openVehicleModal(e,t,i)}function confirmDeleteVehicle(e){closeCardMenus();const t=vehiclesData.find(s=>s.id===e)||{},i=modalOverlay.querySelector(".modal");i&&i.classList.remove("cmp-table-modal"),modalOverlay.classList.add("active");let a=1;const n=()=>{modalContent.innerHTML=`
      <div class="confirm-box">
        <div class="confirm-icon danger"><i data-lucide="trash-2"></i></div>
        <div class="confirm-title">${a===1?"Excluir ve\xEDculo?":"Confirma\xE7\xE3o final"}</div>
        <p class="confirm-text">${a===1?`Voc\xEA est\xE1 prestes a excluir <b>${t.name}</b>. Todos os registros vinculados (abastecimentos, viagens, manuten\xE7\xE3o e auditoria) ser\xE3o apagados permanentemente.`:`\xDAltima confirma\xE7\xE3o: clique abaixo para <b>excluir definitivamente</b> ${t.name}. Esta a\xE7\xE3o n\xE3o pode ser desfeita.`}</p>
        <div class="inline-form-actions">
          <button class="btn ${a===1?"btn-primary":"btn-danger"}" id="delStepBtn"><i data-lucide="trash-2"></i>${a===1?" Continuar":" Excluir Definitivamente"}</button>
          <button class="btn btn-secondary" id="delCancelBtn">Cancelar</button>
        </div>
      </div>`,lucide.createIcons({root:modalContent}),modalContent.querySelector("#delStepBtn").addEventListener("click",async()=>{if(a===1){a=2,n();return}try{await fetchAPI(`/vehicles/${e}`,{method:"DELETE"}),closeModal(),showToast("Ve\xEDculo exclu\xEDdo."),loadVehicles()}catch{}}),modalContent.querySelector("#delCancelBtn").addEventListener("click",closeModal)};n()}function cardMenuCompare(e){closeCardMenus();const t=vehiclesData.find(o=>o.id===e),i=vehiclesData.filter(o=>o.id!==e);if(!i.length){showToast("Cadastre outro ve\xEDculo para comparar.","error");return}const a=o=>o.status==="dispon\xEDvel"?'<span class="cmp-pill disp"><i></i>Dispon\xEDvel</span>':o.status==="em uso"?'<span class="cmp-pill use"><i></i>Em uso</span>':'<span class="cmp-pill mnt"><i></i>Manuten\xE7\xE3o</span>',n=i.map(o=>`
    <tr>
      <td class="pick-cb"><input type="checkbox" class="cmp-pick" data-vid="${o.id}"></td>
      <td class="pick-img"><img src="${o.photo||"/images/default.svg"}" onerror="this.style.display='none'"></td>
      <td class="pick-name">${o.name}</td>
      <td>${o.plate}</td>
      <td>${a(o)}</td>
      <td>${o.avg_consumption?o.avg_consumption+" km/L":"\u2014"}</td>
    </tr>`).join(""),s=modalOverlay.querySelector(".modal");s&&s.classList.remove("cmp-table-modal"),modalOverlay.classList.add("active"),modalContent.innerHTML=`
    <div class="confirm-box pick-box">
      <div class="confirm-icon"><i data-lucide="scale"></i></div>
      <div class="confirm-title">Comparar: ${t?t.name:"Ve\xEDculo"}</div>
      <p class="confirm-text">Selecione com qual(is) ve\xEDculo(s) deseja comparar (at\xE9 3). A compara\xE7\xE3o ser\xE1 aberta automaticamente.</p>
      <div class="pick-scroll">
        <table class="records-table pick-table">
          <thead><tr><th></th><th></th><th>Ve\xEDculo</th><th>Placa</th><th>Status</th><th>Consumo</th></tr></thead>
          <tbody>${n}</tbody>
        </table>
      </div>
      <div class="inline-form-actions pick-actions">
        <button class="btn btn-primary" id="cmpPickGo"><i data-lucide="scale"></i> Comparar Selecionados</button>
        <button class="btn btn-secondary" id="cmpPickCancel">Cancelar</button>
      </div>
    </div>`,lucide.createIcons({root:modalContent}),modalContent.querySelectorAll(".cmp-pick").forEach(o=>{o.addEventListener("change",()=>{const c=modalContent.querySelectorAll(".cmp-pick:checked").length;o.checked&&c>3&&(o.checked=!1,showToast("M\xE1ximo de 4 ve\xEDculos na compara\xE7\xE3o.","error"))})}),modalContent.querySelector("#cmpPickGo").addEventListener("click",()=>{const o=[...modalContent.querySelectorAll(".cmp-pick:checked")].map(c=>+c.dataset.vid);if(!o.length){showToast("Selecione ao menos 1 ve\xEDculo.","error");return}closeModal(),runCompareWith(e,o)}),modalContent.querySelector("#cmpPickCancel").addEventListener("click",closeModal)}function runCompareWith(e,t){const i=navBtns.find(a=>a.dataset.view==="compare");i&&i.click(),selectedForCompare.clear(),[e,...t].slice(0,4).forEach(a=>selectedForCompare.add(a)),compareSelector.querySelectorAll('input[type="checkbox"]').forEach(a=>{const n=selectedForCompare.has(+a.value);a.checked=n;const s=a.closest(".compare-item");s&&s.classList.toggle("selected",n)}),compareBtn.disabled=selectedForCompare.size<2,runComparison()}function updateStats(){const e=document.getElementById("headerStats"),t=vehiclesData.filter(i=>i.status==="dispon\xEDvel").length;e.innerHTML=`
    <div class="stat-chip" title="Total de Ve\xEDculos">
      <i data-lucide="car"></i> ${vehiclesData.length}
    </div>
    <div class="stat-chip" title="Dispon\xEDveis">
      <i data-lucide="check-circle-2"></i> ${t} disp.
    </div>
  `,lucide.createIcons({root:e})}async function openVehicleModal(e,t,i){modalOverlay.classList.add("active"),modalContent.innerHTML='<div class="loading-skeleton" style="height:400px"></div>';try{const a=await fetchAPI(`/vehicles/${e}`),n=await fetchAPI(`/vehicles/${e}/fuel`),s=await fetchAPI(`/vehicles/${e}/trips`),o=await fetchAPI(`/vehicles/${e}/maintenance`),c=await fetchAPI(`/vehicles/${e}/audits`);if(renderModalContent(a,n,s,o,c),t){const p=modalContent.querySelector(`.modal-tab[data-tab="${t}"]`);p&&p.click()}if(i){const p=document.getElementById("editVehicleWrap");p&&(p.style.display="block")}}catch{modalContent.innerHTML='<p class="no-records">Erro ao carregar dados.</p>'}}function closeModal(){modalOverlay.classList.remove("active");const e=modalOverlay.querySelector(".modal");e&&e.classList.remove("cmp-table-modal")}function renderTireWidget(e,t){if(!e||!e.has_data||e.health==null)return`
      <div class="tire-widget empty">
        <i data-lucide="circle-alert"></i>
        <p>Sem registro de troca de pneus.<br>Cadastre uma manuten\xE7\xE3o do tipo <strong>Pneus</strong> com a pr\xF3xima troca para acompanhar aqui.</p>
      </div>`;const i=Math.round(e.health),a=e.overdue||i<30?"critical":i<60?"warn":"good",n=e.overdue?"Vencido!":i<30?"Cr\xEDtico":i<60?"Aten\xE7\xE3o":"Bom",s=Array.from({length:4},(o,c)=>`<span class="tire-dot ${a}" style="opacity:${c<Math.max(1,Math.ceil(i/25))?1:.22}"></span>`).join("");return`
    <div class="tire-value">${i}% <span class="tire-status ${a}">${n}</span></div>
    <div class="progress-bar"><div class="progress-fill ${a}" style="width:${i}%"></div></div>
    <div class="mini-metrics">
      <div><span class="info-item-label">Vida restante</span><span class="info-item-value sm">${e.overdue?"0":e.remaining_km.toLocaleString("pt-BR")} km</span></div>
      <div><span class="info-item-label">Pr\xF3x. troca</span><span class="info-item-value sm">${e.next_due_km?e.next_due_km.toLocaleString("pt-BR")+" km":"\u2014"}</span></div>
      <div><span class="info-item-label">\xDAltima troca</span><span class="info-item-value sm">${e.last_service?new Date(e.last_service).toLocaleDateString("pt-BR"):"\u2014"} \u2022 ${e.km_at_service.toLocaleString("pt-BR")} km</span></div>
    </div>
    <div class="tire-dots">${s}</div>
  `}function renderMaintProgress(e,t){const i=e.filter(c=>c.status==="pendente"),a=i.filter(c=>c.next_due_km&&c.next_due_km<=t).length,n=e.filter(c=>c.status==="concluida").length,s=e.reduce((c,p)=>c+(+p.cost||0),0),o=e.length?Math.round(n/e.length*100):0;return`
    <div class="mini-metrics">
      <div><span class="info-item-label">Pendentes</span><span class="info-item-value sm">${i.length}</span></div>
      <div><span class="info-item-label">Vencidas</span><span class="info-item-value sm">${a}</span></div>
      <div><span class="info-item-label">Conclu\xEDdas</span><span class="info-item-value sm">${n}</span></div>
      <div><span class="info-item-label">Custo total</span><span class="info-item-value sm">${moeda(s)}</span></div>
    </div>
    <div class="progress-wrap">
      <div class="progress-label"><span>Conclu\xEDdas (${o}%)</span><span>${n}/${e.length}</span></div>
      <div class="progress-bar"><div class="progress-fill" style="width:${o}%"></div></div>
    </div>
    ${a?`<div class="due-callout"><i data-lucide="alert-triangle"></i> ${a} manuten\xE7\xE3o(\xF5es) vencida(s) \u2014 confira na aba Manuten\xE7\xE3o.</div>`:i.length?'<div class="muted-hint"><i data-lucide="clock"></i> H\xE1 manuten\xE7\xE3o(\xF5es) pendente(s) \u2014 confira na aba Manuten\xE7\xE3o.</div>':'<div class="muted-hint ok"><i data-lucide="shield-check"></i> Nenhuma manuten\xE7\xE3o pendente.</div>'}
  `}function toggleVehicleEdit(){const e=document.getElementById("editVehicleWrap");e&&(e.style.display=e.style.display==="none"?"block":"none")}async function saveVehicleEdit(e,t){e.preventDefault();const i=Object.fromEntries(new FormData(e.target).entries());try{await fetchAPI(`/vehicles/${t}`,{method:"PUT",body:JSON.stringify(i)}),showToast("Dados do ve\xEDculo atualizados!"),openVehicleModal(t),loadVehicles()}catch{}}function renderModalContent(e,t,i,a,n){const s=n.find(l=>l.status==="emprestado"),c=["Documentos do ve\xEDculo","Tri\xE2ngulo de sinaliza\xE7\xE3o","Estepe","Kit de ferramentas","Extintor","R\xE1dio/som","Lataria sem avarias","Pneus e calibragem","Luzes e setas","Cinto de seguran\xE7a"].map(l=>`<label class="check-item"><input type="checkbox" name="items" value="${l}"> ${l}</label>`).join(""),p=t.reduce((l,g)=>l+g.liters,0),h=t.reduce((l,g)=>l+g.total_cost,0),d=i.reduce((l,g)=>l+(g.distance!=null?+g.distance:g.km_end!=null&&g.km_start!=null?+g.km_end-+g.km_start:0),0),m=a.filter(l=>l.status==="pendente").length,v=a.filter(l=>l.status==="pendente"&&l.next_due_km&&l.next_due_km<=e.current_km).length,y=a.reduce((l,g)=>l+(+g.cost||0),0),r=n.filter(l=>l.status==="emprestado").length,x=a.filter(l=>l.status==="concluida").length,b=e.finance||calcFinance(e),u=e.tire_health,_=e.operating_cost_per_km!=null?e.operating_cost_per_km:e.operating_cost_total&&d>0?+(+e.operating_cost_total/d).toFixed(2):null;let k=null;if(t.length>=2){const l=[...t].sort((w,S)=>w.km_at_fill-S.km_at_fill),g=l[l.length-1].km_at_fill-l[0].km_at_fill,E=l.slice(1).reduce((w,S)=>w+S.liters,0);k=E>0?+(g/E).toFixed(1):null}const $=(l,g,E,w="")=>`
    <div class="info-stat ${w}" title="${g}">
      <i data-lucide="${l}"></i>
      <div class="info-stat-text">
        <span class="info-stat-label">${g}</span>
        <span class="info-stat-value">${E}</span>
      </div>
    </div>
  `,f=(l,g)=>`
    <div class="info-item">
      <div class="info-item-label">${l}</div>
      <div class="info-item-value">${g}</div>
    </div>
  `;modalContent.innerHTML=`
    <div class="modal-hero">
      <div class="modal-hero-img">
        <img src="${e.photo||"/images/default.svg"}" alt="${e.name}" onerror="this.src='/images/default.svg'">
      </div>
      <div class="modal-hero-info">
        <h2>${e.name}</h2>
        <p>${e.type.toUpperCase()} \u2022 ANO ${e.year} \u2022 ${e.fuel_type.toUpperCase()} \u2022 ${e.color.toUpperCase()}</p>
        <div class="modal-hero-badges">
          <span class="badge"><i data-lucide="hash"></i> ${e.plate}</span>
          <span class="badge"><i data-lucide="tag"></i> ${e.code}</span>
          <span class="badge" style="text-transform:capitalize">${e.status}</span>
          <button class="hero-edit" onclick="showVehicleQRCode(${e.id})"><i data-lucide="qr-code"></i> Ver QR Code</button>
          <button class="hero-edit" onclick="toggleVehicleEdit()"><i data-lucide="pencil"></i> Editar dados</button>
        </div>
      </div>
    </div>

    <div id="editVehicleWrap" style="display:none">
      <form id="formVehicleEdit" class="inline-form active" onsubmit="saveVehicleEdit(event, ${e.id})">
        <h4><i data-lucide="pencil"></i> Editar dados do ve\xEDculo</h4>
        <div class="form-row">
          <div><label>Nome *</label><input type="text" name="name" required value="${e.name}"></div>
          <div><label>Placa *</label><input type="text" name="plate" required value="${e.plate}"></div>
          <div><label>C\xF3digo *</label><input type="text" name="code" required value="${e.code}"></div>
          <div><label>Tipo</label>
            <select name="type">
              <option value="carro" ${e.type==="carro"?"selected":""}>Carro</option>
              <option value="caminhonete" ${e.type==="caminhonete"?"selected":""}>Caminhonete</option>
              <option value="van" ${e.type==="van"?"selected":""}>Van</option>
              <option value="\xF4nibus" ${e.type==="\xF4nibus"?"selected":""}>\xD4nibus</option>
            </select>
          </div>
          <div><label>Ano</label><input type="number" name="year" value="${e.year||""}"></div>
          <div><label>Cor</label><input type="text" name="color" value="${e.color||""}"></div>
          <div><label>Combust\xEDvel</label>
            <select name="fuel_type">
              <option value="flex" ${e.fuel_type==="flex"?"selected":""}>Flex</option>
              <option value="gasolina" ${e.fuel_type==="gasolina"?"selected":""}>Gasolina</option>
              <option value="etanol" ${e.fuel_type==="etanol"?"selected":""}>Etanol</option>
              <option value="diesel" ${e.fuel_type==="diesel"?"selected":""}>Diesel</option>
            </select>
          </div>
          <div><label>KM Atual</label><input type="number" step="0.1" name="current_km" value="${e.current_km}"></div>
          <div><label>Valor de Compra (R$)</label><input type="number" step="0.01" min="0" name="purchase_value" value="${e.purchase_value||""}"></div>
          <div><label>Data de Compra</label><input type="date" name="purchase_date" value="${e.purchase_date||""}"></div>
          <div><label>Status</label>
            <select name="status">
              <option value="dispon\xEDvel" ${e.status==="dispon\xEDvel"?"selected":""}>Dispon\xEDvel</option>
              <option value="em uso" ${e.status==="em uso"?"selected":""}>Em Uso</option>
              <option value="manuten\xE7\xE3o" ${e.status==="manuten\xE7\xE3o"?"selected":""}>Manuten\xE7\xE3o</option>
            </select>
          </div>
        </div>
        <div class="inline-form-actions">
          <button type="submit" class="btn btn-primary btn-sm">Salvar altera\xE7\xF5es</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="toggleVehicleEdit()">Cancelar</button>
        </div>
      </form>
    </div>

    <div class="modal-tabs" id="modalTabs">
      <button class="modal-tab active" data-tab="info">Geral</button>
      <button class="modal-tab" data-tab="fuels">Abastecimentos (${t.length})</button>
      <button class="modal-tab" data-tab="trips">Viagens (${i.length})</button>
      <button class="modal-tab" data-tab="maintenance">Manuten\xE7\xE3o (${a.length})</button>
      <button class="modal-tab" data-tab="audits">Auditoria (${n.length})</button>
    </div>

    <div class="modal-tab-content active" id="tab-info">
      <div class="info-stats">
        ${$("gauge","KM Atual",e.current_km.toLocaleString("pt-BR")+" km")}
        ${$("fuel","Consumo M\xE9dio",k?k+" km/L":"\u2014")}
        ${$("droplets","Litros Abastecidos",p.toFixed(1)+" L")}
        ${$("circle-dollar-sign","Gasto Combust\xEDvel","R$ "+h.toFixed(2))}
        ${$("map","KM em Viagens",d.toFixed(1)+" km")}
        ${$("route","Viagens",i.length)}
        ${$("wrench","Manuten\xE7\xE3o Pendente",m,m?"warn":"")}
        ${$("circle-dollar-sign","Custo Manuten\xE7\xE3o","R$ "+y.toFixed(2))}
      </div>

      <div class="info-sections">
        <div class="info-section">
          <h4>Identifica\xE7\xE3o</h4>
          <div class="info-grid">
            ${f("Placa",e.plate)}
            ${f("C\xF3digo Patrim\xF4nio",e.code)}
            ${f("Tipo",e.type)}
            ${f("Ano",e.year||"\u2014")}
          </div>
        </div>
        <div class="info-section">
          <h4>Caracter\xEDsticas</h4>
          <div class="info-grid">
            ${f("Cor",e.color||"\u2014")}
            ${f("Combust\xEDvel",e.fuel_type)}
            ${f("Status",`<span style="color:${e.status==="dispon\xEDvel"?"var(--green)":e.status==="em uso"?"var(--status-in-use)":"var(--status-maintenance)"};text-transform:capitalize">${e.status}</span>`)}
            ${f("Empr\xE9stimo Ativo",s?s.driver_name:"Nenhum")}
          </div>
        </div>
        <div class="info-section">
          <h4>Financeiro & Custo</h4>
          <div class="info-grid">
            ${f("Valor de Compra",b.has_value?moeda(b.purchase_value):"N\xE3o informado")}
            ${f("Valor Atual Estimado",b.has_value?moeda(b.estimated_value):"\u2014")}
            ${f("Desvaloriza\xE7\xE3o",b.has_value?moeda(b.value_lost)+" ("+b.depreciation_pct+"%)":"\u2014")}
            ${f("Custo por KM",_!=null?moeda(_):"\u2014")}
          </div>
          ${b.has_value?`
            <div class="progress-wrap">
              <div class="progress-label"><span>Valor retido vs. compra</span><span>${b.retained_pct}%</span></div>
              <div class="progress-bar"><div class="progress-fill" style="width:${Math.min(100,b.retained_pct)}%"></div></div>
              <div class="fin-note">${b.years_owned} ano(s) de uso \u2022 ${b.has_value?"j\xE1 desvalorizou "+moeda(b.value_lost):""}</div>
            </div>
          `:'<p class="muted-hint">Defina o <strong>valor</strong> e a <strong>data de compra</strong> (bot\xE3o "Editar dados") para acompanhar a valoriza\xE7\xE3o.</p>'}
        </div>
        <div class="info-section">
          <h4>Sa\xFAde dos Pneus</h4>
          ${renderTireWidget(u,e.current_km)}
        </div>
        <div class="info-section">
          <h4>Manuten\xE7\xE3o & Auditoria</h4>
          <div class="info-grid">
            ${f("Manuten\xE7\xF5es Pendentes",`<span style="color:${m?"var(--status-maintenance)":"var(--green)"}">${m}${v?" ("+v+" vencida)":""}</span>`)}
            ${f("Conclu\xEDdas",x)}
            ${f("Custo Total",moeda(y))}
            ${f("Empr\xE9stimos",`${n.length} realizados \u2022 ${r?`<span style="color:var(--status-in-use)">${r} aberto</span>`:"nenhum aberto"}`)}
          </div>
          ${renderMaintProgress(a,e.current_km)}
        </div>
      </div>
    </div>

    <div class="modal-tab-content" id="tab-fuels">
      <button class="add-record-btn" onclick="document.getElementById('formFuel').classList.toggle('active')">
        <i data-lucide="plus"></i> Novo Abastecimento
      </button>
      
      <form id="formFuel" class="inline-form" onsubmit="submitFuel(event, ${e.id})">
        <h4>Registrar Abastecimento</h4>
        <div class="form-row">
          <div><label>Data</label><input type="date" name="date" required></div>
          <div><label>Litros</label><input type="number" step="0.01" name="liters" required></div>
          <div><label>Valor/L (R$)</label><input type="number" step="0.01" name="cost_per_liter" required></div>
          <div><label>Valor Total (R$)</label><input type="number" step="0.01" name="total_cost" required></div>
          <div><label>KM no Painel</label><input type="number" step="0.1" name="km_at_fill" required></div>
        </div>
        <div class="inline-form-actions">
          <button type="submit" class="btn btn-primary btn-sm">Salvar</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="this.closest('form').classList.remove('active')">Cancelar</button>
        </div>
      </form>

      <div style="margin-top:20px; max-height: 250px; overflow-y: auto;">
        ${renderTable(t,["Data","Litros","R$/L","Total","KM"],l=>`
          <tr>
            <td>${new Date(l.date).toLocaleDateString("pt-BR")}</td>
            <td>${l.liters.toFixed(1)} L</td>
            <td>R$ ${l.cost_per_liter.toFixed(2)}</td>
            <td><strong>R$ ${l.total_cost.toFixed(2)}</strong></td>
            <td>${l.km_at_fill.toLocaleString("pt-BR")} km</td>
          </tr>
        `)}
      </div>
    </div>

    <div class="modal-tab-content" id="tab-trips">
      <button class="add-record-btn" onclick="document.getElementById('formTrip').classList.toggle('active')">
        <i data-lucide="plus"></i> Nova Viagem
      </button>
      
      <form id="formTrip" class="inline-form" onsubmit="submitTrip(event, ${e.id})">
        <h4>Registrar Viagem</h4>
        <div class="form-row">
          <div><label>Data</label><input type="date" name="date" required></div>
          <div><label>Destino</label><input type="text" name="destination" required></div>
          <div><label>Motorista</label><input type="text" name="driver_name" required></div>
          <div><label>Total de KM</label><input type="number" step="0.1" min="0" name="km_total" placeholder="Ex: 120" required></div>
        </div>
        <div class="inline-form-actions">
          <button type="submit" class="btn btn-primary btn-sm">Salvar</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="this.closest('form').classList.remove('active')">Cancelar</button>
        </div>
      </form>

      <div style="margin-top:20px; max-height: 250px; overflow-y: auto;">
        ${renderTable(i,["Data","Destino","Motorista","Dist\xE2ncia"],l=>`
          <tr>
            <td>${new Date(l.date).toLocaleDateString("pt-BR")}</td>
            <td>${l.destination}</td>
            <td>${l.driver_name}</td>
<td><strong>${(l.distance!=null?+l.distance:l.km_end!=null&&l.km_start!=null?+l.km_end-+l.km_start:0).toFixed(1)} km</strong></td>
          </tr>
        `)}
      </div>
    </div>

    <div class="modal-tab-content" id="tab-maintenance">
      <div class="maint-quick">
        <span class="maint-chip pend">${m} pendente(s)</span>
        <span class="maint-chip due">${v} vencida(s)</span>
        <span class="maint-chip done">${x} conclu\xEDda(s)</span>
        <span class="maint-chip cost">${moeda(y)} de custo</span>
      </div>

      <button class="add-record-btn" onclick="document.getElementById('formMaint').classList.toggle('active')">
        <i data-lucide="plus"></i> Nova Manuten\xE7\xE3o
      </button>
      
      <form id="formMaint" class="inline-form" onsubmit="submitMaintenance(event, ${e.id})">
        <h4>Registrar Manuten\xE7\xE3o</h4>
        <div class="form-row">
          <div><label>Data</label><input type="date" name="date" required></div>
          <div><label>Tipo</label>
            <select name="service_type">
              <option value="troca de \xF3leo">Troca de \xD3leo</option>
              <option value="revis\xE3o">Revis\xE3o</option>
              <option value="pneus">Pneus</option>
              <option value="freios">Freios</option>
              <option value="filtros">Filtros</option>
              <option value="bateria">Bateria</option>
              <option value="suspens\xE3o">Suspens\xE3o</option>
              <option value="outro">Outro</option>
            </select>
          </div>
          <div><label>Descri\xE7\xE3o</label><input type="text" name="description"></div>
          <div><label>Custo (R$)</label><input type="number" step="0.01" name="cost"></div>
          <div><label>KM do Servi\xE7o</label><input type="number" step="0.1" name="km_at_service"></div>
          <div><label>Pr\xF3xima Troca (KM)</label><input type="number" step="0.1" name="next_due_km"></div>
        </div>
        <div class="inline-form-actions">
          <button type="submit" class="btn btn-primary btn-sm">Salvar</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="this.closest('form').classList.remove('active')">Cancelar</button>
        </div>
      </form>

      <div style="margin-top:20px; max-height: 300px; overflow-y: auto;">
        ${renderTable(a,["Data","Tipo","Custo","KM","Pr\xF3x.","Status",""],l=>`
          <tr class="${l.status==="pendente"&&l.next_due_km&&l.next_due_km<=e.current_km?"row-due":""}">
            <td>${new Date(l.date).toLocaleDateString("pt-BR")}</td>
            <td>${l.service_type}</td>
            <td>R$ ${(+l.cost).toFixed(2)}</td>
            <td>${l.km_at_service.toLocaleString("pt-BR")} km</td>
            <td>${l.next_due_km?l.next_due_km.toLocaleString("pt-BR")+" km":"\u2014"}</td>
            <td>
              <span class="maint-status ${l.status==="pendente"?"due":"done"}">${l.status}</span>
            </td>
            <td class="row-actions">
              ${l.status==="pendente"?`<button class="icon-btn" onclick="updateMaintenance(${l.id}, 'concluida', ${e.id})" title="Concluir"><i data-lucide="check"></i></button>`:""}
              <button class="icon-btn danger" onclick="deleteMaintenance(${l.id}, ${e.id})" title="Excluir"><i data-lucide="trash-2"></i></button>
            </td>
          </tr>
        `)}
      </div>
    </div>

    <div class="modal-tab-content" id="tab-audits">
      ${s?`
        <div class="tev-active">
          <h4>Empr\xE9stimo em andamento</h4>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-item-label">Motorista</div>
              <div class="info-item-value">${s.driver_name}</div>
            </div>
            <div class="info-item">
              <div class="info-item-label">Sa\xEDda em</div>
              <div class="info-item-value">${new Date(s.checkout_date).toLocaleDateString("pt-BR")} \u2022 ${s.km_start.toLocaleString("pt-BR")} km</div>
            </div>
          </div>
          <h4>Devolu\xE7\xE3o do Ve\xEDculo</h4>
          <form id="formAuditReturn" class="inline-form active" onsubmit="returnAudit(event, ${s.id}, ${e.id})">
            <div class="form-row">
              <div><label>Data Devolu\xE7\xE3o *</label><input type="date" name="return_date" required></div>
              <div><label>KM Devolu\xE7\xE3o *</label><input type="number" step="0.1" name="km_end" required></div>
              <div><label>Recebido por</label><input type="text" name="returned_by"></div>
            </div>
            <div class="inline-form-actions">
              <button type="submit" class="btn btn-primary btn-sm">Registrar Devolu\xE7\xE3o</button>
            </div>
          </form>
        </div>
      `:`
        <button class="add-record-btn" onclick="document.getElementById('formAudit').classList.toggle('active')">
          <i data-lucide="clipboard-list"></i> Registrar Sa\xEDda (TEV)
        </button>
        
        <form id="formAudit" class="inline-form" onsubmit="submitAudit(event, ${e.id})">
          <h4>Termo de Entrega \u2014 Sa\xEDda do Ve\xEDculo</h4>
          <div class="form-row">
            <div><label>Motorista *</label><input type="text" name="driver_name" required></div>
            <div><label>Respons\xE1vel (servidor)</label><input type="text" name="responsible"></div>
            <div><label>Data Sa\xEDda *</label><input type="date" name="checkout_date" required></div>
            <div><label>KM Sa\xEDda *</label><input type="number" step="0.1" name="km_start" required></div>
            <div><label>Previs\xE3o Devolu\xE7\xE3o</label><input type="date" name="expected_return"></div>
          </div>
          <h4>Checklist de Itens</h4>
          <div class="check-grid">${c}</div>
          <div class="form-row" style="margin-top:10px">
            <div style="grid-column:1/-1"><label>Observa\xE7\xF5es</label><input type="text" name="observations"></div>
          </div>
          <div class="inline-form-actions">
            <button type="submit" class="btn btn-primary btn-sm">Registrar Sa\xEDda</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="this.closest('form').classList.remove('active')">Cancelar</button>
          </div>
        </form>
      `}

      <div style="margin-top:20px; max-height: 300px; overflow-y: auto;">
        ${renderTable(n,["Sa\xEDda","Motorista","KM Sa\xEDda","KM Devol.","Status",""],l=>`
          <tr>
            <td>${new Date(l.checkout_date).toLocaleDateString("pt-BR")}</td>
            <td>${l.driver_name}</td>
            <td>${l.km_start.toLocaleString("pt-BR")} km</td>
            <td>${l.km_end?l.km_end.toLocaleString("pt-BR")+" km":"\u2014"}</td>
            <td><span class="maint-status ${l.status==="emprestado"?"due":"done"}">${l.status}</span></td>
            <td class="row-actions">
              <button class="icon-btn danger" onclick="deleteAudit(${l.id}, ${e.id})" title="Excluir"><i data-lucide="trash-2"></i></button>
            </td>
          </tr>
        `)}
      </div>
    </div>
  `,lucide.createIcons({root:modalContent});const M=modalContent.querySelectorAll(".modal-tab"),L=modalContent.querySelectorAll(".modal-tab-content");M.forEach(l=>{l.addEventListener("click",()=>{M.forEach(g=>g.classList.remove("active")),L.forEach(g=>g.classList.remove("active")),l.classList.add("active"),document.getElementById(`tab-${l.dataset.tab}`).classList.add("active")})})}function renderTable(e,t,i){return!e||e.length===0?'<div class="no-records"><i data-lucide="inbox"></i><p>Nenhum registro encontrado.</p></div>':`
    <table class="records-table">
      <thead><tr>${t.map(a=>`<th>${a}</th>`).join("")}</tr></thead>
      <tbody>${e.map(i).join("")}</tbody>
    </table>
  `}async function handleAddVehicle(e){e.preventDefault();const t=new FormData(e.target),i=Object.fromEntries(t.entries()),a=e.target.querySelector('button[type="submit"]');a.disabled=!0;try{await fetchAPI("/vehicles",{method:"POST",body:JSON.stringify(i)}),showToast("Ve\xEDculo cadastrado com sucesso!"),e.target.reset(),navBtns[0].click(),loadVehicles()}catch{}finally{a.disabled=!1}}async function submitFuel(e,t){e.preventDefault();const i=Object.fromEntries(new FormData(e.target).entries());try{await fetchAPI(`/vehicles/${t}/fuel`,{method:"POST",body:JSON.stringify(i)}),showToast("Abastecimento registrado!"),openVehicleModal(t),loadVehicles()}catch{}}async function submitTrip(e,t){e.preventDefault();const i=Object.fromEntries(new FormData(e.target).entries());try{await fetchAPI(`/vehicles/${t}/trips`,{method:"POST",body:JSON.stringify(i)}),showToast("Viagem registrada!"),openVehicleModal(t),loadVehicles()}catch{}}async function submitMaintenance(e,t){e.preventDefault();const i=Object.fromEntries(new FormData(e.target).entries());try{await fetchAPI(`/vehicles/${t}/maintenance`,{method:"POST",body:JSON.stringify(i)}),showToast("Manuten\xE7\xE3o registrada!"),openVehicleModal(t),loadVehicles()}catch{}}async function updateMaintenance(e,t,i){try{await fetchAPI(`/maintenance/${e}`,{method:"PUT",body:JSON.stringify({status:t})}),showToast("Manuten\xE7\xE3o conclu\xEDda!"),openVehicleModal(i),loadVehicles()}catch{}}async function deleteMaintenance(e,t){if(confirm("Excluir este registro de manuten\xE7\xE3o?"))try{await fetchAPI(`/maintenance/${e}`,{method:"DELETE"}),showToast("Registro exclu\xEDdo!"),openVehicleModal(t),loadVehicles()}catch{}}async function submitAudit(e,t){e.preventDefault();const i=e.target,a=[...i.querySelectorAll('input[name="items"]:checked')].map(s=>s.value),n=Object.fromEntries(new FormData(i).entries());n.items=JSON.stringify(a);try{await fetchAPI(`/vehicles/${t}/audits`,{method:"POST",body:JSON.stringify(n)}),showToast("Sa\xEDda registrada (TEV)!"),openVehicleModal(t),loadVehicles()}catch{}}async function returnAudit(e,t,i){e.preventDefault();const a=Object.fromEntries(new FormData(e.target).entries());try{await fetchAPI(`/audits/${t}/return`,{method:"PUT",body:JSON.stringify(a)}),showToast("Devolu\xE7\xE3o registrada!"),openVehicleModal(i),loadVehicles()}catch{}}async function deleteAudit(e,t){if(confirm("Excluir este registro de auditoria?"))try{await fetchAPI(`/audits/${e}`,{method:"DELETE"}),showToast("Registro exclu\xEDdo!"),openVehicleModal(t),loadVehicles()}catch{}}function renderCompareSelector(){if(compareSelector.innerHTML="",compareResults.style.display="none",selectedForCompare.clear(),compareBtn.disabled=!0,vehiclesData.length<2){compareSelector.innerHTML='<p class="no-records">Cadastre pelo menos 2 ve\xEDculos para comparar.</p>';return}vehiclesData.forEach(e=>{const t=e.status==="dispon\xEDvel"?"disp":e.status==="em uso"?"use":"mnt",i=e.status==="dispon\xEDvel"?"Dispon\xEDvel":e.status==="em uso"?"Em uso":"Manuten\xE7\xE3o",a=e.avg_consumption?`${e.avg_consumption} km/L`:"sem consumo",n=document.createElement("label");n.className="compare-item",n.innerHTML=`
      <input type="checkbox" value="${e.id}">
      <div class="compare-item-img"><img src="${e.photo||"/images/default.svg"}" onerror="this.style.display='none'"></div>
      <div class="compare-item-info">
        <div class="compare-item-name">${e.name}</div>
        <div class="compare-item-meta">
          <span class="cmp-pill ${t}"><i></i>${i}</span>
          <span class="compare-item-plate">${e.plate} \u2022 ${a}</span>
        </div>
      </div>
    `;const s=n.querySelector("input");s.addEventListener("change",()=>{if(s.checked){if(selectedForCompare.size>=4){s.checked=!1,showToast("M\xE1ximo de 4 ve\xEDculos para compara\xE7\xE3o.","error");return}selectedForCompare.add(e.id),n.classList.add("selected")}else selectedForCompare.delete(e.id),n.classList.remove("selected");compareBtn.disabled=selectedForCompare.size<2}),compareSelector.appendChild(n)})}async function runComparison(){if(!(selectedForCompare.size<2)){compareBtn.disabled=!0,compareBtn.innerHTML='<i data-lucide="loader-2" class="spin"></i> Analisando...',lucide.createIcons();try{const e=Array.from(selectedForCompare).join(","),t=await fetchAPI(`/compare?ids=${e}`);renderCompareResults(t)}catch{}finally{compareBtn.disabled=!1,compareBtn.innerHTML='<i data-lucide="bar-chart-3"></i> Atualizar Compara\xE7\xE3o',lucide.createIcons()}}}function renderCompareResults(e){const t=e.filter(d=>d.stats.avg_consumption!=null),i=t.length?Math.max(...t.map(d=>d.stats.avg_consumption)):0,a=e.filter(d=>d.stats.operating_cost_per_km!=null),n=a.length?Math.min(...a.map(d=>d.stats.operating_cost_per_km)):0,s=a.length?Math.max(...a.map(d=>d.stats.operating_cost_per_km)):0,o={consumo:35,custo:30,manutencao:20,disponibilidade:15},c=e.map(d=>{const m=d.stats;let v=0,y=0;const r={};if(i&&m.avg_consumption!=null&&(r.consumo=Math.round(m.avg_consumption/i*100),v+=o.consumo,y+=o.consumo*r.consumo),a.length&&m.operating_cost_per_km!=null&&n>0){const u=s-n||n;r.custo=Math.round(100-(m.operating_cost_per_km-n)/u*100),v+=o.custo,y+=o.custo*r.custo}let x=100-m.maintenance_overdue*25-m.maintenance_open*6;const b=d.tire_health||{};return b.has_data&&(b.overdue||b.health!=null&&b.health<30)&&(x-=10),r.manutencao=Math.max(0,Math.min(100,x)),v+=o.manutencao,y+=o.manutencao*r.manutencao,r.disponibilidade=d.status==="dispon\xEDvel"?100:d.status==="em uso"?55:15,v+=o.disponibilidade,y+=o.disponibilidade*r.disponibilidade,{v:d,crit:r,score:v?Math.round(y/v):0}}).sort((d,m)=>m.score-d.score);compareResults.style.display="block",compareResults.innerHTML=`
    <h3>An\xE1lise Comparativa</h3>
    ${renderCompareInsight(c)}
    ${cmpSection("trophy","Classifica\xE7\xE3o por Pontua\xE7\xE3o","Do melhor ao pior, considerando consumo, custo, manuten\xE7\xE3o e disponibilidade",renderComparePodium(c))}
    ${cmpSection("bar-chart-3","Indicadores de Desempenho","Cada gr\xE1fico destaca a melhor op\xE7\xE3o para aquele indicador",`
      <div class="compare-charts-grid">
        ${compareChart(e,"Consumo M\xE9dio","Maior \xE9 melhor","consumo",{icon:"fuel",fmt:d=>d.v.stats.avg_consumption!=null?d.v.stats.avg_consumption+" km/L":null,empty:"Sem abastecimentos suficientes para calcular o consumo."})}
        ${compareChart(e,"Custo por KM (combust\xEDvel + manuten\xE7\xE3o)","Menor \xE9 melhor","custo_km",{icon:"coins",money:!0,empty:"Sem viagens registradas para calcular o custo por km."})}
        ${compareChart(e,"Custo Operacional Total","Menor \xE9 melhor","custo_total",{icon:"wallet",money:!0,empty:"Sem gastos de combust\xEDvel ou manuten\xE7\xE3o."})}
        ${compareChart(e,"Valoriza\xE7\xE3o \u2014 Valor retido","Maior \xE9 melhor","retencao",{icon:"trending-up",fmt:d=>d.v.finance.has_value?d.v.finance.retained_pct+"%":null,empty:"Cadastre valor e data de compra para analisar a valoriza\xE7\xE3o."})}
        ${compareChart(e,"Sa\xFAde dos Pneus","Maior \xE9 melhor","pneus",{icon:"circle-dot",fmt:d=>d.v.tire_health.has_data&&d.v.tire_health.health!=null?d.v.tire_health.health+"%":null,empty:"Registre a troca de pneus na manuten\xE7\xE3o para analisar."})}
        ${compareChart(e,"Manuten\xE7\xE3o em Aberto","Menor \xE9 melhor","manut_aberta",{icon:"wrench",fmt:d=>d.val+(d.v.stats.maintenance_overdue?` (${d.v.stats.maintenance_overdue} vencida${d.v.stats.maintenance_overdue>1?"s":""})`:""),empty:"Nenhuma manuten\xE7\xE3o pendente."})}
      </div>`)}
    ${cmpSection("table-2","Resumo em Tabela","Todos os dados lado a lado \u2014 abra no centro ou imprima",renderCompareSummary(c))}
  `,lucide.createIcons();const p=compareResults.querySelector(".cmp-open-center-btn");p&&p.addEventListener("click",openCompareTableCenter);const h=compareResults.querySelector(".cmp-print-btn");h&&h.addEventListener("click",printCompareTable)}function valueFor(e,t){switch(t){case"consumo":return e.stats.avg_consumption;case"custo_km":return e.stats.operating_cost_per_km;case"custo_total":return e.stats.operating_cost;case"retencao":return e.finance.has_value&&e.finance.retained_pct!=null?e.finance.retained_pct:null;case"pneus":return e.tire_health.has_data&&e.tire_health.health!=null?e.tire_health.health:null;case"manut_aberta":return e.stats.maintenance_open;default:return null}}function compareChart(e,t,i,a,{money:n,fmt:s,empty:o,icon:c="bar-chart-3"}={}){const p=e.map(u=>({v:u,val:valueFor(u,a)})).filter(u=>u.val!=null),h=`<span class="cmp-chart-head"><span class="cmp-chart-ico"><i data-lucide="${c}"></i></span><span>${t}</span></span>`;if(!p.length)return`<div class="compare-chart-section">
      <div class="compare-chart-title">${h}<span class="chart-dir none">sem dados</span></div>
      <p class="no-records">${o||"Sem dados para este gr\xE1fico."}</p>
    </div>`;const d=Math.max(...p.map(u=>u.val)),m=Math.min(...p.map(u=>u.val)),v=i==="Maior \xE9 melhor",y=v?"up":"down",r=v?p.find(u=>u.val===d):p.find(u=>u.val===m),x=r?`${r.v.name} \u2014 ${s?s(r):n?moeda(r.val):r.val}`:"",b=p.map(u=>{const _=v&&u.val===d||!v&&u.val===m,k=v&&u.val===m&&d!==m||!v&&u.val===d&&d!==m,$=_?"best":k?"worst":"normal",f=d>0?Math.max(15,u.val/d*100):5,M=s?s(u):n?moeda(u.val):u.val,L=_?'<i data-lucide="star" class="cmp-star"></i>':"";return`
      <div class="compare-bar-row">
        <div class="compare-bar-label" title="${u.v.name}">
          <img src="${u.v.photo||"/images/default.svg"}" onerror="this.style.display='none'">
          <span>${u.v.name}</span>
        </div>
        <div class="compare-bar-track">
          <div class="compare-bar-fill ${$}" style="width:0%" data-width="${f}%"></div>
        </div>
        <div class="compare-bar-value ${_?"best":""}"><span class="cmp-val-pill ${_?"best":k?"worst":""}">${L}${M}</span></div>
      </div>`}).join("");return`
    <div class="compare-chart-section" style="display:flex; flex-direction:column; gap: 16px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div class="compare-chart-title" style="margin:0;">${h}</div>
        <span class="chart-dir ${y}" style="font-size:11px; font-weight:800; background:var(--surface); padding:4px 8px; border-radius:6px; color:var(--text-muted);">${v?"\u25B2 MAIOR \xC9 MELHOR":"\u25BC MENOR \xC9 MELHOR"}</span>
      </div>
      <div class="compare-chart-sub" style="font-size:13px; color:var(--text); margin-top:-8px; padding-bottom:12px; border-bottom:1px solid var(--border);">${x?`<span class="cmp-leader-tag" style="background:rgba(var(--primary-rgb),0.1); color:var(--primary); padding:2px 6px; border-radius:4px; margin-right:6px; font-size:11px; font-weight:800; text-transform:uppercase;">Vencedor</span><b style="font-size:14px; font-weight:800;">${x}</b>`:i}</div>
      <div class="compare-bars" style="margin-top:4px;">${b}</div>
    </div>`}function cmpSection(e,t,i,a){return`
    <div class="cmp-section">
      <div class="cmp-section-title">
        <span class="cmp-section-ico"><i data-lucide="${e}"></i></span>
        <div><h4>${t}</h4><p>${i}</p></div>
      </div>
      ${a}
    </div>`}function renderCompareInsight(e){const t=e[0],i=t.score>=80?"Excelente escolha":t.score>=65?"Boa escolha":t.score>=50?"Use com aten\xE7\xE3o":"Evite usar",a=t.score>=80?"badge-check":t.score>=65?"thumbs-up":t.score>=50?"alert-triangle":"octagon-x",n=t.score>=80?"excel":t.score>=65?"good":t.score>=50?"warn":"bad",s=[...e].filter(d=>d.v.stats.avg_consumption!=null).sort((d,m)=>m.v.stats.avg_consumption-d.v.stats.avg_consumption)[0],o=[...e].filter(d=>d.v.stats.operating_cost_per_km!=null).sort((d,m)=>d.v.stats.operating_cost_per_km-m.v.stats.operating_cost_per_km)[0],c=e.filter(d=>d.v.stats.maintenance_overdue>0),p=e.filter(d=>d.v.stats.maintenance_open>0&&d.v.stats.maintenance_overdue===0),h=[];return s&&h.push(s.v.id===t.v.id?`<li><i data-lucide="fuel"></i><span><b>${s.v.name}</b> \xE9 o mais econ\xF4mico: <b>${s.v.stats.avg_consumption} km/L</b>.</span></li>`:`<li><i data-lucide="fuel"></i><span>Mais econ\xF4mico: <b>${s.v.name}</b> com ${s.v.stats.avg_consumption} km/L \u2014 por\xE9m ${t.v.name} vence no geral.</span></li>`),o&&(o.v.id===t.v.id?h.push(`<li><i data-lucide="coins"></i><span><b>${o.v.name}</b> tem o menor custo por km: <b>${moeda(o.v.stats.operating_cost_per_km)}</b>.</span></li>`):t.v.stats.operating_cost_per_km!=null?h.push(`<li><i data-lucide="coins"></i><span>Menor custo por km: <b>${o.v.name}</b> (${moeda(o.v.stats.operating_cost_per_km)}) \u2014 ${t.v.name} esteve em ${moeda(t.v.stats.operating_cost_per_km)}/km.</span></li>`):h.push(`<li><i data-lucide="coins"></i><span>Menor custo por km: <b>${o.v.name}</b> (${moeda(o.v.stats.operating_cost_per_km)}). ${t.v.name} ainda sem dado de custo/km.</span></li>`)),c.length?h.push(`<li><i data-lucide="alert-triangle"></i><span><b>${c.map(d=>d.v.name).join(", ")}</b> com manuten\xE7\xE3o vencida \u2014 evite at\xE9 resolver.</span></li>`):p.length?h.push(`<li><i data-lucide="wrench"></i><span><b>${p.map(d=>d.v.name).join(", ")}</b> tem manuten\xE7\xE3o pendente (agendada).</span></li>`):h.push('<li><i data-lucide="circle-check"></i><span>Nenhuma manuten\xE7\xE3o pendente entre os selecionados.</span></li>'),`
    <div class="compare-insight ${n}">
      <div class="insight-icon"><i data-lucide="${a}"></i></div>
      <div class="insight-body">
        <div class="insight-title">Recomenda\xE7\xE3o: ${i} \u2014 ${t.v.name} (${t.score} pts)</div>
        <ul class="insight-points">${h.join("")}</ul>
      </div>
    </div>`}function renderComparePodium(e){return`
    <div class="compare-podium">
      ${e.map((t,i)=>{const a=t.v,n=i===0,s=i===0?"trophy":i===1?"medal":i===2?"award":"hash",o=a.status==="dispon\xEDvel"?"disp":a.status==="em uso"?"use":"mnt",c=a.status==="dispon\xEDvel"?"Dispon\xEDvel":a.status==="em uso"?"Em uso":"Manuten\xE7\xE3o";return`
          <div class="cmp-card ${n?"winner":""}">
            ${n?'<div class="cmp-ribbon"><i data-lucide="star"></i>Melhor escolha</div>':""}
            <div class="cmp-head">
              <div class="cmp-rank"><i data-lucide="${s}"></i>${i+1}\xBA</div>
              <img src="${a.photo||"/images/default.svg"}" onerror="this.style.display='none'">
              <div class="cmp-title">
                <div class="cmp-name">${a.name}</div>
                <div class="cmp-plate">${a.plate} \u2022 ${a.type||""}${a.year?" \u2022 "+a.year:""}</div>
              </div>
            </div>
            <div class="cmp-score" style="--p:${t.score}">
              <span class="cmp-score-num">${t.score}</span>
              <span class="cmp-score-label">pontos</span>
            </div>
            <div class="cmp-criteria">
              ${cmpCrit("Consumo",t.crit.consumo,"fuel")}
              ${cmpCrit("Custo/KM",t.crit.custo,"coins")}
              ${cmpCrit("Manuten\xE7\xE3o",t.crit.manutencao,"wrench")}
              ${cmpCrit("Dispon\xEDvel",t.crit.disponibilidade,"circle-check")}
            </div>
            <div class="cmp-tags">
              <span class="cmp-pill ${o}"><i></i>${c}</span>
              ${a.stats.maintenance_overdue?`<span class="cmp-pill danger"><i></i>${a.stats.maintenance_overdue} vencida${a.stats.maintenance_overdue>1?"s":""}</span>`:""}
              ${a.tire_health.has_data&&a.tire_health.health!=null&&a.tire_health.health<30?'<span class="cmp-pill warn"><i></i>Pneus cr\xEDticos</span>':""}
            </div>
          </div>`}).join("")}
    </div>`}function cmpCrit(e,t,i){if(t==null)return"";const a=t>=75?"good":t>=40?"mid":"bad";return`
    <div class="cmp-crit">
      <div class="cmp-crit-top"><i data-lucide="${i}"></i><span>${e}</span><b class="${a}">${t}</b></div>
      <div class="cmp-crit-track"><div class="cmp-crit-fill ${a}" style="width:${Math.max(4,t)}%"></div></div>
    </div>`}function renderCompareSummary(e){const t=[{key:"cons",label:"Consumo",higher:!0,fmt:s=>s.stats.avg_consumption!=null?s.stats.avg_consumption+" km/L":null},{key:"costKm",label:"Custo/KM",higher:!1,fmt:s=>s.stats.operating_cost_per_km!=null?moeda(s.stats.operating_cost_per_km):null},{key:"costTot",label:"Custo Op. Total",higher:!1,fmt:s=>moeda(s.stats.operating_cost)},{key:"km",label:"KM Rodado",higher:!0,fmt:s=>s.stats.total_trip_km.toLocaleString("pt-BR")+" km"},{key:"open",label:"Manut. Aberta",higher:!1,fmt:s=>s.stats.maintenance_open?`${s.stats.maintenance_open}${s.stats.maintenance_overdue?` (${s.stats.maintenance_overdue} venc.)`:""}`:"\u2014"},{key:"tires",label:"Pneus",higher:!0,fmt:s=>s.tire_health.has_data&&s.tire_health.health!=null?s.tire_health.health+"%":"\u2014"},{key:"value",label:"Valor Atual",higher:!0,fmt:s=>s.finance.has_value?moeda(s.finance.estimated_value):"\u2014"},{key:"ret",label:"Reten\xE7\xE3o",higher:!0,fmt:s=>s.finance.has_value?s.finance.retained_pct+"%":"\u2014"},{key:"score",label:"Score",higher:!0,fmt:s=>`<span class="score-chip">${s.score}</span>`}],i=(s,o)=>{const c=s.v;return{cons:c.stats.avg_consumption,costKm:c.stats.operating_cost_per_km,costTot:c.stats.operating_cost,km:c.stats.total_trip_km,open:c.stats.maintenance_open,tires:c.tire_health.has_data&&c.tire_health.health!=null?c.tire_health.health:null,value:c.finance.has_value?c.finance.estimated_value:null,ret:c.finance.has_value?c.finance.retained_pct:null,score:s.score}[o]},a={},n={};return t.forEach(s=>{const o=e.map(c=>i(c,s.key)).filter(c=>c!=null);o.length&&(a[s.key]=s.higher?Math.max(...o):Math.min(...o),n[s.key]=s.higher?Math.min(...o):Math.max(...o))}),`
    <div class="compare-table-wrap">
      <div class="compare-table-actions">
        <button type="button" class="cmp-action-btn cmp-open-center-btn"><i data-lucide="maximize-2"></i> Abrir no Centro</button>
        <button type="button" class="cmp-action-btn primary cmp-print-btn"><i data-lucide="printer"></i> Imprimir Tabela</button>
      </div>
      <div class="compare-table-scroll">
        <table class="compare-summary">
          <thead>
            <tr>
              <th>Ve\xEDculo</th>
              ${t.map(s=>`<th>${s.label}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${e.map(s=>{const o=s.v,c=o.status==="dispon\xEDvel"?"Disp.":o.status==="em uso"?"Em uso":"Manut.";return`
                <tr>
                  <td>
                    <div class="cmp-vehicle">
                      <img src="${o.photo||"/images/default.svg"}" onerror="this.style.display='none'">
                      <div>
                        <div class="cmp-vehicle-name">${o.name}</div>
                        <div class="cmp-vehicle-sub"><span class="cmp-pill st-mini ${o.status==="dispon\xEDvel"?"disp":o.status==="em uso"?"use":"mnt"}"><i></i>${c}</span>${o.plate}</div>
                      </div>
                    </div>
                  </td>
                  ${t.map(p=>{const h=i(s,p.key),d=a[p.key]!=null&&h===a[p.key],m=n[p.key]!=null&&h===n[p.key]&&h!==a[p.key];return`<td class="${d?" best-cell":m?" worst-cell":""}">${p.fmt(o)}</td>`}).join("")}
                </tr>`}).join("")}
          </tbody>
        </table>
      </div>
    </div>`}function openCompareTableCenter(){const e=compareResults.querySelector(".compare-summary");if(!e)return;const t=modalOverlay.querySelector(".modal");t&&t.classList.add("cmp-table-modal"),modalOverlay.classList.add("active"),modalContent.innerHTML=`
    <div class="cmp-modal-head">
      <h3><i data-lucide="table-2"></i> Tabela Comparativa</h3>
      <button type="button" class="cmp-action-btn primary" id="cmpModalPrint"><i data-lucide="printer"></i> Imprimir</button>
    </div>
    <div class="compare-table-scroll cmp-modal-table-view">${e.outerHTML}</div>`,lucide.createIcons({root:modalContent}),modalContent.querySelector("#cmpModalPrint").addEventListener("click",printCompareTable)}function printCompareTable(){const e=compareResults.querySelector(".compare-summary");if(!e)return;const t=window.open("","_blank","width=1050,height=720");if(!t){showToast("Permita pop-ups para imprimir.","error");return}t.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Compara\xE7\xE3o de Ve\xEDculos</title>
<link rel="stylesheet" href="${location.origin}${location.pathname.match(/^.*?\/~\w+/)[0]}/styles.css">
<style>
  body { background: #fff !important; color: #111 !important; padding: 28px; font-family: Inter, system-ui, sans-serif; }
  .cmp-print-head { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
  .cmp-print-head img { width: 30px; height: 30px; }
  .cmp-print-head h1 { font-size: 20px; margin: 0; color: #1B5E20; }
  .cmp-print-head p { margin: 0; font-size: 12px; color: #666; }
  .compare-table-scroll { overflow: visible; }
  .compare-summary { border-collapse: collapse; background: #fff; }
  .compare-summary th, .compare-summary td { border: 1px solid #bbb; padding: 8px 10px; }
  .compare-summary td.best-cell { background: #e7f8e7; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <div class="cmp-print-head">
    <img src="${compareResults.querySelector(".cmp-vehicle img")?compareResults.querySelector(".cmp-vehicle img").src:""}" onerror="this.style.display='none'">
    <div><h1>Compara\xE7\xE3o de Ve\xEDculos</h1><p>Gerado em ${new Date().toLocaleString("pt-BR")}</p></div>
  </div>
  <div class="compare-table-scroll">${e.outerHTML}</div>
</body>
</html>`),t.document.close(),t.focus(),setTimeout(()=>{t.print()},400)}async function loadDashboard(){const e=document.getElementById("kpiGrid");e.innerHTML='<div class="kpi-card loading-skeleton" style="height:100px"></div>'.repeat(4);try{const t=await fetchAPI("/dashboard");renderDashboard(t)}catch{e.innerHTML='<div class="no-records">Erro ao carregar relat\xF3rios</div>'}}function renderDashboard(e){const{totals:t,monthly:i,ranking:a,maintenance_alerts:n,open_audits:s,recent_trips:o,fleet_finance:c,maintenance_report:p}=e,h=[{icon:"car",label:"Ve\xEDculos",value:t.vehicles,sub:`${t.available} dispon\xEDveis`,cls:"green"},{icon:"gauge",label:"KM Rodado",value:t.total_trip_km.toLocaleString("pt-BR"),sub:`${t.trip_count} viagens`,cls:"green"},{icon:"fuel",label:"Gasto Combust\xEDvel",value:"R$ "+t.total_fuel_cost.toLocaleString("pt-BR"),sub:`${t.total_liters} litros`,cls:"green"},{icon:"wrench",label:"Manuten\xE7\xE3o",value:"R$ "+t.total_maintenance_cost.toLocaleString("pt-BR"),sub:`${n.filter(r=>r.overdue).length} vencidos`,cls:"red"}];document.getElementById("kpiGrid").innerHTML=h.map(r=>`
    <div class="kpi-card">
      <div class="kpi-icon ${r.cls}"><i data-lucide="${r.icon}"></i></div>
      <div class="kpi-info">
        <div class="kpi-label">${r.label}</div>
        <div class="kpi-value">${r.value}</div>
        <div class="kpi-sub">${r.sub}</div>
      </div>
    </div>
  `).join("");const d=Math.max(1,...i.map(r=>r.cost));document.getElementById("monthlyBars").innerHTML=i.map(r=>`
    <div class="dash-bar-row">
      <div class="dash-bar-label">${r.label}</div>
      <div class="dash-bar-track">
        <div class="dash-bar-fill" style="width:${Math.max(2,r.cost/d*100)}%"><span>R$ ${r.cost.toLocaleString("pt-BR")}</span></div>
      </div>
    </div>
  `).join("")||'<p class="no-records">Sem abastecimentos nos \xFAltimos meses.</p>';const m=Math.max(1,...a.map(r=>r.total_fuel_cost));document.getElementById("rankingList").innerHTML=a.length?a.map((r,x)=>`
        <div class="rank-row">
          <div class="rank-pos">${x+1}</div>
          <img class="rank-img" src="${r.photo||"/images/default.svg"}" onerror="this.style.display='none'">
          <div class="rank-info">
            <div class="rank-name">${r.name}</div>
            <div class="rank-sub">${r.plate} \u2022 ${r.total_liters} L \u2022 ${r.avg_consumption?r.avg_consumption+" km/L":"sem consumo"}</div>
          </div>
          <div class="rank-cost"><strong>R$ ${r.total_fuel_cost.toLocaleString("pt-BR")}</strong></div>
          <div class="rank-bar"><div style="width:${r.total_fuel_cost/m*100}%"></div></div>
        </div>
      `).join(""):'<p class="no-records">Sem dados de abastecimento.</p>';const v=a.filter(r=>r.avg_consumption!=null),y=Math.max(1,...v.map(r=>r.avg_consumption));document.getElementById("fleetConsumption").innerHTML=v.length?v.map(r=>`
        <div class="dash-bar-row">
          <div class="dash-bar-label">${r.name}</div>
          <div class="dash-bar-track">
            <div class="dash-bar-fill best" style="width:${Math.max(2,r.avg_consumption/y*100)}%"><span>${r.avg_consumption} km/L</span></div>
          </div>
        </div>
      `).join(""):'<p class="no-records">Sem dados suficientes de consumo.</p>',document.getElementById("recentTrips").innerHTML=o.length?renderTable(o,["Data","Ve\xEDculo","Destino","KM"],r=>`
        <tr>
          <td>${new Date(r.date).toLocaleDateString("pt-BR")}</td>
          <td>${r.vehicle_name}</td>
          <td>${r.destination}</td>
          <td><strong>${(r.distance!=null?+r.distance:r.km_end!=null&&r.km_start!=null?+r.km_end-+r.km_start:0).toFixed(1)} km</strong></td>
        </tr>
      `):'<p class="no-records">Nenhuma viagem registrada.</p>',document.getElementById("maintAlerts").innerHTML=n.length?n.map(r=>`
        <div class="alert-item ${r.overdue?"overdue":""}">
          <div class="alert-icon"><i data-lucide="${r.overdue?"alert-triangle":"clock"}"></i></div>
          <div class="alert-info">
            <div class="alert-title">${r.vehicle_name} \u2014 <span class="alert-type">${r.service_type}</span></div>
            <div class="alert-sub">Pr\xF3x. em ${r.next_due_km.toLocaleString("pt-BR")} km \u2022 atual ${r.current_km.toLocaleString("pt-BR")} km</div>
          </div>
          <span class="alert-badge ${r.overdue?"overdue":""}">${r.overdue?"VENCIDO":r.km_left+" km restantes"}</span>
        </div>
      `).join(""):'<p class="no-records"><i data-lucide="shield-check"></i> Nenhuma manuten\xE7\xE3o pendente.</p>',document.getElementById("openAudits").innerHTML=s.length?renderTable(s,["Ve\xEDculo","Motorista","Sa\xEDda","KM Sa\xEDda","Prev. Devolu\xE7\xE3o"],r=>`
        <tr>
          <td>${r.vehicle_name}</td>
          <td>${r.driver_name}</td>
          <td>${new Date(r.checkout_date).toLocaleDateString("pt-BR")}</td>
          <td>${r.km_start.toLocaleString("pt-BR")} km</td>
          <td>${r.expected_return?new Date(r.expected_return).toLocaleDateString("pt-BR"):"\u2014"}</td>
        </tr>
      `):'<p class="no-records">Nenhum empr\xE9stimo em aberto.</p>',renderFinance(c,p?p.by_vehicle:[]),p&&renderMaintCenter(p),lucide.createIcons({root:document.getElementById("viewDashboard")})}function renderFinance(e,t){const i=[{icon:"banknote",label:"Valor de Compra",value:moeda(e.total_purchase_value),sub:"investimento total da frota",cls:"green"},{icon:"trending-up",label:"Valor Atual Estimado",value:moeda(e.total_estimated_value),sub:`ap\xF3s ${e.fleet_depreciation_pct}% de deprecia\xE7\xE3o`,cls:"green"},{icon:"trending-down",label:"Desvaloriza\xE7\xE3o",value:moeda(e.total_value_lost),sub:"patrim\xF4nio perdido",cls:"red"},{icon:"circle-dollar-sign",label:"Custo Operacional",value:moeda(e.total_operating_cost),sub:`combust\xEDvel + manuten\xE7\xE3o \u2022 ${e.fleet_cost_per_km!=null?moeda(e.fleet_cost_per_km)+"/km":"sem km rodado"}`,cls:"green"}];document.getElementById("financeGrid").innerHTML=i.map(a=>`
    <div class="fin-card">
      <div class="fin-icon ${a.cls}"><i data-lucide="${a.icon}"></i></div>
      <div class="fin-info">
        <div class="fin-label">${a.label}</div>
        <div class="fin-value">${a.value}</div>
        <div class="fin-sub">${a.sub}</div>
      </div>
    </div>
  `).join(""),document.getElementById("financeList").innerHTML=t.length?t.map(a=>{const n=a.finance||{},s=!!n.has_value,o=s?Math.min(100,Math.max(0,n.retained_pct||0)):0;return`
          <div class="fin-row">
            <div class="fin-row-name">${a.name}<span>${a.plate}</span></div>
            <div class="fin-row-track"><div class="fin-row-fill" style="width:${o}%"></div></div>
            <div class="fin-row-val">${s?`<strong>${moeda(n.estimated_value)}</strong> <span class="fin-dep">\u2212${n.depreciation_pct}%</span>`:'<span class="fin-dep">sem valor informado</span>'}</div>
          </div>`}).join(""):'<p class="no-records">Sem ve\xEDculos para exibir.</p>'}function renderMaintCenter(e){maintReportData=e;const t=e.summary;document.getElementById("maintSummaryStats").innerHTML=`
    <div class="mstat"><span class="mstat-val">${t.total}</span><span class="mstat-label">registros</span></div>
    <div class="mstat pend"><span class="mstat-val">${t.pending}</span><span class="mstat-label">pendentes</span></div>
    <div class="mstat due"><span class="mstat-val">${t.overdue}</span><span class="mstat-label">vencidas</span></div>
    <div class="mstat done"><span class="mstat-val">${t.done}</span><span class="mstat-label">conclu\xEDdas</span></div>
    <div class="mstat cost"><span class="mstat-val">${moeda(t.cost_total)}</span><span class="mstat-label">custo total</span></div>
    <div class="mstat tires"><span class="mstat-val">${t.tire_health_average!=null?t.tire_health_average+"%":"\u2014"}</span><span class="mstat-label">sa\xFAde dos pneus</span></div>
  `,document.getElementById("maintByVehicle").innerHTML=e.by_vehicle.length?e.by_vehicle.map(n=>`
        <div class="maint-fleet-row">
          <div class="maint-fleet-name">${n.name}<span>${n.plate}</span></div>
          <div class="maint-fleet-track"><div class="maint-fleet-fill ${n.pending?n.overdue?"overdue":"pending":"ok"}" style="width:${n.total?Math.round(n.pending/n.total*100):0}%"></div></div>
          <div class="maint-fleet-meta">${n.pending?(n.overdue?n.overdue+" vencida(s) + ":"")+n.pending+" pendente(s)":"em dia"} \u2022 ${moeda(n.cost)}</div>
        </div>
      `).join(""):'<p class="no-records">Nenhuma manuten\xE7\xE3o registrada na frota.</p>';const i=document.getElementById("maintFilterVehicle");i&&(i.innerHTML='<option value="">Todos os ve\xEDculos</option>'+e.by_vehicle.map(n=>`<option value="${n.id}">${n.name}</option>`).join(""),i.onchange=renderMaintItemsFiltered);const a=document.getElementById("maintFilterStatus");a&&(a.onchange=renderMaintItemsFiltered),renderMaintItemsFiltered()}function renderMaintItemsFiltered(){const e=document.getElementById("maintFilterVehicle"),t=document.getElementById("maintFilterStatus"),i=document.getElementById("maintItemsTable");if(!maintReportData||!e||!t||!i)return;let a=maintReportData.items;const n=e.value,s=t.value;n&&(a=a.filter(o=>String(o.vehicle_id)===n)),s==="pendente"?a=a.filter(o=>o.status==="pendente"&&!o.overdue):s==="concluida"?a=a.filter(o=>o.status==="concluida"):s==="vencido"&&(a=a.filter(o=>o.status==="pendente"&&o.overdue)),i.innerHTML=a.length?renderTable(a,["Ve\xEDculo","Data","Tipo","Custo","KM servi\xE7o","Pr\xF3x. troca","Status"],o=>`
        <tr class="${o.overdue?"row-due":""}">
          <td>${o.vehicle_name} <span class="table-sub">${o.vehicle_plate}</span></td>
          <td>${new Date(o.date).toLocaleDateString("pt-BR")}</td>
          <td>${o.service_type}</td>
          <td>${moeda(o.cost)}</td>
          <td>${o.km_at_service.toLocaleString("pt-BR")} km</td>
          <td>${o.next_due_km?o.next_due_km.toLocaleString("pt-BR")+" km":"\u2014"}</td>
          <td><span class="maint-status ${o.status==="pendente"?"due":"done"}">${o.overdue?"VENCIDO":o.status==="pendente"?"pendente":"conclu\xEDda"}</span></td>
        </tr>
      `):'<p class="no-records">Nenhum registro com os filtros selecionados.</p>',lucide.createIcons({root:i})}async function loadSchedules(){const e=document.getElementById("schedulesTimeline");if(e){e.innerHTML='<div style="text-align:center;padding:40px;color:var(--text-muted)">Carregando agendamentos...</div>';try{const t=await fetchAPI("/schedules");if(!t.length){e.innerHTML=`
        <div style="text-align:center;padding:60px 20px;">
          <div style="width:80px;height:80px;border-radius:50%;background:var(--surface);display:flex;align-items:center;justify-content:center;margin:0 auto 20px">
            <i data-lucide="calendar-x" style="width:36px;height:36px;color:var(--text-muted)"></i>
          </div>
          <h3 style="color:var(--text);margin-bottom:8px;font-size:20px">Nenhum agendamento futuro</h3>
          <p style="color:var(--text-muted);max-width:400px;margin:0 auto;line-height:1.6">Os agendamentos criados no app mobile aparecer\xE3o aqui.</p>
        </div>`,lucide.createIcons({root:e});return}e.innerHTML=t.map(i=>{const a=i.date?i.date.split("-"):[];let n="\u2014",s="",o="";a.length===3&&(o=a[0],s=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"][parseInt(a[1],10)-1]||"",n=a[2]);const c=i.photo||"";return`
        <div class="dash-card history-card" style="display:flex; gap: 20px; align-items: stretch; margin-bottom: 16px; padding: 20px; cursor: default;">
          
          <!-- Date Column -->
          <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; min-width: 80px; border-right: 1px solid var(--border); padding-right: 20px;">
            <span style="font-size:28px; font-weight:900; color:var(--text); line-height:1;">${n}</span>
            <span style="font-size:14px; font-weight:700; color:var(--primary); text-transform:uppercase; margin-top:4px;">${s}</span>
            <span style="font-size:12px; font-weight:600; color:var(--text-muted); margin-top:2px;">${o}</span>
          </div>

          <!-- Content Column -->
          <div style="flex: 1; display:flex; flex-direction:column; justify-content:center;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
              <div style="display:flex; align-items:center; gap: 14px;">
                ${c?`<img src="${c}" style="width:52px;height:52px;border-radius:12px;object-fit:cover;border:2px solid var(--border)" alt="">`:`<div style="width:52px;height:52px;border-radius:12px;background:var(--surface);display:flex;align-items:center;justify-content:center;border:2px solid var(--border)">
                  <i data-lucide="car" style="width:24px;height:24px;color:var(--text-muted)"></i>
                </div>`}
                <div>
                  <h4 style="font-size:17px;font-weight:800;color:var(--text);margin:0 0 6px">${i.vehicle_name||"Ve\xEDculo Desconhecido"}</h4>
                  <div style="display:flex; align-items:center; gap: 10px;">
                    <span style="color:var(--text-muted);font-size:13px;font-weight:700;background:var(--surface);padding:2px 8px;border-radius:6px;"><i data-lucide="hash" style="width:12px;height:12px;display:inline-block;vertical-align:-2px"></i> ${i.plate||"\u2014"}</span>
                  </div>
                </div>
              </div>
              <div style="text-align:right;">
                <span style="display:inline-flex; align-items:center; gap:6px; background:var(--surface); padding:8px 14px; border-radius:20px; font-size:14px; font-weight:800; color:var(--text); box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                  <i data-lucide="clock" style="width:16px;height:16px;color:var(--primary)"></i>
                  ${i.time_out||"--:--"} \xE0s ${i.time_in||"--:--"}
                </span>
              </div>
            </div>

            <div style="display:flex; gap: 20px; background:var(--bg); border-radius:12px; padding:14px 16px; align-items:center;">
              <div style="flex:1;">
                <div style="font-size:11px; color:var(--text-muted); font-weight:800; text-transform:uppercase; margin-bottom:6px; letter-spacing: 0.5px;">Motivo / Destino</div>
                <div style="font-size:14px; font-weight:600; color:var(--text);">${i.reason||"\u2014"}</div>
              </div>
            </div>
          </div>
        </div>
      `}).join(""),lucide.createIcons({root:e})}catch{e.innerHTML='<div style="text-align:center;padding:40px;color:#e53935">Erro ao carregar agendamentos.</div>'}}}let realtimeInterval=null;function formatDuration(e){if(!e||e<=0)return"00:00:00";const t=Math.floor(e/1e3),i=Math.floor(t/3600).toString().padStart(2,"0"),a=Math.floor(t%3600/60).toString().padStart(2,"0"),n=(t%60).toString().padStart(2,"0");return`${i}:${a}:${n}`}async function loadRealtime(){const e=document.getElementById("realtimeGrid");if(!e)return;realtimeInterval&&clearInterval(realtimeInterval);async function t(){try{const a=(await fetchAPI("/vehicles")).filter(n=>n.status==="em uso"&&n.active_trip_start);if(!a.length){e.innerHTML=`
          <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
            <div style="width:80px;height:80px;border-radius:50%;background:var(--surface);display:flex;align-items:center;justify-content:center;margin:0 auto 20px">
              <i data-lucide="map-pin-off" style="width:36px;height:36px;color:var(--text-muted)"></i>
            </div>
            <h3 style="color:var(--text);margin-bottom:8px;font-size:20px">Nenhuma viagem ativa</h3>
            <p style="color:var(--text-muted);max-width:400px;margin:0 auto;line-height:1.6">
              Quando um motorista iniciar uma viagem pelo app mobile,<br>ela aparecer\xE1 aqui em tempo real.
            </p>
          </div>
        `,lucide.createIcons({root:e});return}e.innerHTML=a.map(n=>{const s=Date.now()-n.active_trip_start,o=formatDuration(s),c="#E65100",p=n.photo||"";return`
          <div class="dash-card" style="border-left: 4px solid ${c}; position: relative; overflow: hidden;">
            <div style="position:absolute;top:0;right:0;bottom:0;width:4px;background: linear-gradient(180deg, ${c}, transparent);"></div>
            
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
              <div style="width:12px;height:12px;border-radius:50%;background:${c};animation:pulse-dot 2s ease-in-out infinite"></div>
              <span style="color:${c};font-weight:800;font-size:12px;letter-spacing:1px;text-transform:uppercase">VIAGEM EM ANDAMENTO</span>
            </div>

            <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px">
              ${p?`<img src="${p}" style="width:56px;height:56px;border-radius:16px;object-fit:cover;border:2px solid var(--border)" alt="">`:`<div style="width:56px;height:56px;border-radius:16px;background:var(--surface);display:flex;align-items:center;justify-content:center;border:2px solid var(--border)">
                <i data-lucide="car" style="width:24px;height:24px;color:var(--text-muted)"></i>
              </div>`}
              <div>
                <h4 style="font-size:18px;font-weight:800;color:var(--text);margin:0 0 4px">${n.name}</h4>
                <span style="color:var(--text-muted);font-size:13px;font-weight:600">${n.plate} \u2022 ${(n.type||"ve\xEDculo").toUpperCase()}</span>
              </div>
            </div>

            <div style="background:var(--surface);border-radius:16px;padding:16px;margin-bottom:16px">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
                <i data-lucide="clock" style="width:20px;height:20px;color:${c}"></i>
                <span style="font-size:28px;font-weight:900;color:var(--text);letter-spacing:2px;font-variant-numeric:tabular-nums" data-timer="${n.active_trip_start}">${o}</span>
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                <i data-lucide="map-pin" style="width:18px;height:18px;color:var(--text-muted)"></i>
                <span style="color:var(--text);font-weight:600">${n.active_trip_dest||"Destino n\xE3o informado"}</span>
              </div>
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap">
              <div style="flex:1;min-width:120px;background:var(--surface);border-radius:12px;padding:12px;text-align:center">
                <div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-bottom:4px;text-transform:uppercase">Motorista</div>
                <div style="font-size:14px;font-weight:800;color:var(--text)">${n.active_trip_driver||"N\xE3o informado"}</div>
              </div>
              <div style="flex:1;min-width:120px;background:var(--surface);border-radius:12px;padding:12px;text-align:center">
                <div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-bottom:4px;text-transform:uppercase">KM Atual</div>
                <div style="font-size:14px;font-weight:800;color:var(--text)">${(n.current_km||0).toLocaleString("pt-BR")} km</div>
              </div>
            </div>
          </div>
        `}).join(""),lucide.createIcons({root:e})}catch{e.innerHTML='<div class="no-records" style="grid-column:1/-1">Erro ao carregar dados em tempo real.</div>'}}await t(),realtimeInterval&&clearInterval(realtimeInterval),realtimeInterval=setInterval(()=>{document.querySelectorAll("[data-timer]").forEach(a=>{const n=parseInt(a.dataset.timer);n&&(a.textContent=formatDuration(Date.now()-n))})},1e3),setTimeout(()=>{const i=document.querySelector(".nav button.active");i&&i.dataset.view==="realtime"&&t()},15e3)}const observer=new MutationObserver(()=>{document.querySelectorAll(".compare-bar-fill").forEach(e=>{e.style.width==="0%"&&setTimeout(()=>{e.style.width=e.dataset.width},50)})});observer.observe(document.body,{childList:!0,subtree:!0});async function loadHistory(){const e=document.getElementById("historyTimeline");if(e){e.innerHTML='<div style="text-align:center;padding:40px;color:var(--text-muted)">Carregando hist\xF3rico...</div>';try{const t=await fetchAPI("/trips");if(!t.length){e.innerHTML=`
        <div style="text-align:center;padding:60px 20px;">
          <div style="width:80px;height:80px;border-radius:50%;background:var(--surface);display:flex;align-items:center;justify-content:center;margin:0 auto 20px">
            <i data-lucide="history" style="width:36px;height:36px;color:var(--text-muted)"></i>
          </div>
          <h3 style="color:var(--text);margin-bottom:8px;font-size:20px">Nenhum registro encontrado</h3>
          <p style="color:var(--text-muted);max-width:400px;margin:0 auto;line-height:1.6">As viagens conclu\xEDdas no app aparecer\xE3o aqui.</p>
        </div>`,lucide.createIcons({root:e});return}e.innerHTML=t.map(i=>{const a=i.date?i.date.split("-"):[];let n="\u2014",s="",o="";a.length===3&&(o=a[0],s=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"][parseInt(a[1],10)-1]||"",n=a[2]);const c=i.photo||"";return`
        <div class="dash-card history-card" style="display:flex; gap: 20px; align-items: stretch; margin-bottom: 16px; padding: 20px; cursor: default;">
          
          <!-- Date Column -->
          <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; min-width: 80px; border-right: 1px solid var(--border); padding-right: 20px;">
            <span style="font-size:28px; font-weight:900; color:var(--text); line-height:1;">${n}</span>
            <span style="font-size:14px; font-weight:700; color:var(--primary); text-transform:uppercase; margin-top:4px;">${s}</span>
            <span style="font-size:12px; font-weight:600; color:var(--text-muted); margin-top:2px;">${o}</span>
          </div>

          <!-- Content Column -->
          <div style="flex: 1; display:flex; flex-direction:column; justify-content:center;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
              <div style="display:flex; align-items:center; gap: 14px;">
                ${c?`<img src="${c}" style="width:52px;height:52px;border-radius:12px;object-fit:cover;border:2px solid var(--border)" alt="">`:`<div style="width:52px;height:52px;border-radius:12px;background:var(--surface);display:flex;align-items:center;justify-content:center;border:2px solid var(--border)">
                  <i data-lucide="car" style="width:24px;height:24px;color:var(--text-muted)"></i>
                </div>`}
                <div>
                  <h4 style="font-size:17px;font-weight:800;color:var(--text);margin:0 0 6px">${i.vehicle_name||"Ve\xEDculo Desconhecido"}</h4>
                  <div style="display:flex; align-items:center; gap: 10px;">
                    <span style="color:var(--text-muted);font-size:13px;font-weight:700;background:var(--surface);padding:2px 8px;border-radius:6px;"><i data-lucide="hash" style="width:12px;height:12px;display:inline-block;vertical-align:-2px"></i> ${i.plate||"\u2014"}</span>
                    <span style="width:4px;height:4px;border-radius:50%;background:var(--border)"></span>
                    <span style="color:var(--text-muted);font-size:13px;font-weight:600;"><i data-lucide="user" style="width:14px;height:14px;display:inline-block;vertical-align:-2px;margin-right:2px"></i> ${i.driver_name||"\u2014"}</span>
                  </div>
                </div>
              </div>
              <div style="text-align:right; display:flex; flex-direction:column; gap:8px; align-items:flex-end;">
                <span style="display:inline-flex; align-items:center; gap:6px; background:var(--surface); padding:8px 14px; border-radius:20px; font-size:14px; font-weight:800; color:var(--text); box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                  <i data-lucide="navigation" style="width:16px;height:16px;color:var(--primary)"></i>
                  ${i.km_total>0?i.km_total.toLocaleString("pt-BR")+" km":"\u2014"}
                </span>
                ${i.duration_ms?`
                <span style="display:inline-flex; align-items:center; gap:6px; background:rgba(16,185,129,0.1); padding:4px 10px; border-radius:12px; font-size:12px; font-weight:700; color:#10b981;">
                  <i data-lucide="timer" style="width:12px;height:12px;"></i>
                  ${formatDuration(i.duration_ms)}
                </span>`:""}
              </div>
            </div>

            <div style="display:flex; gap: 20px; background:var(--bg); border-radius:12px; padding:14px 16px; align-items:center;">
              <div style="flex:1;">
                <div style="font-size:11px; color:var(--text-muted); font-weight:800; text-transform:uppercase; margin-bottom:6px; letter-spacing: 0.5px;">Destino</div>
                <div style="font-size:14px; font-weight:700; color:var(--text); display:flex; align-items:center; gap:8px;">
                  <i data-lucide="map-pin" style="width:16px;height:16px;color:#E65100;"></i> ${i.destination||"\u2014"}
                </div>
              </div>
              <div style="width:1px; height:36px; background:var(--border);"></div>
              <div style="flex:1;">
                <div style="font-size:11px; color:var(--text-muted); font-weight:800; text-transform:uppercase; margin-bottom:6px; letter-spacing: 0.5px;">Motivo</div>
                <div style="font-size:14px; font-weight:600; color:var(--text);">${i.purpose||"Servi\xE7o"}</div>
              </div>
            </div>
          </div>
        </div>
      `}).join(""),lucide.createIcons({root:e})}catch{e.innerHTML='<div style="text-align:center;padding:40px;color:#e53935">Erro ao carregar hist\xF3rico.</div>'}}}
