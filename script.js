/* ============================
   JavaScript: quản lý menu + trạng thái + countdown
   ============================ */

const $ = sel => document.querySelector(sel)
const $$ = sel => Array.from(document.querySelectorAll(sel))
const logEl = $('#log')
const activeCount = $('#active-count')
const savedStatus = $('#saved-status')
const statusList = $('#status-list')

const switches = $$('[data-key]')
const state = {}

/* ---------- Expiry: 10 ngày từ lần khởi tạo (client-side) ---------- */
/* Lưu ý: thời gian này là tính tại trình duyệt người dùng.
   Nếu muốn cố định một thời điểm nhất định, thay đổi expiry = new Date('2025-12-01T00:00:00') */
const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000
let expiryTs = Number(localStorage.getItem('ff_demo_expiry_ts') || 0)
if (!expiryTs) {
  expiryTs = Date.now() + TEN_DAYS_MS
  localStorage.setItem('ff_demo_expiry_ts', String(expiryTs))
}
const expiryDate = new Date(expiryTs)
$('#expiry-datetime').textContent = expiryDate.toLocaleString()

function formatRemaining(ms) {
  if (ms <= 0) return '00 ngày 00:00:00'
  const sec = Math.floor(ms / 1000)
  const days = Math.floor(sec / 86400)
  const hours = Math.floor((sec % 86400) / 3600)
  const mins = Math.floor((sec % 3600) / 60)
  const secs = sec % 60
  return `${String(days).padStart(2,'0')} ngày ${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`
}

function updateCountdown() {
  const now = Date.now()
  const remaining = expiryTs - now
  const display = formatRemaining(remaining)
  $('#expiry-count').textContent = display
  if (remaining <= 0) {
    // expired: disable all switches and buttons
    switches.forEach(s => {
      s.classList.remove('on')
      s.classList.add('disabled')
      s.style.pointerEvents = 'none'
    })
    $('#save-btn').disabled = true
    $('#reset-btn').disabled = true
    $('#open-app').disabled = true
    // visual badge
    $('#saved-status').textContent = 'Đã lưu: Hết hạn'
    saveTempLog('Thời gian sử dụng đã hết hạn — chức năng bị khoá')
    clearInterval(countdownInterval)
  }
}

const countdownInterval = setInterval(updateCountdown, 1000)
updateCountdown()

/* ---------- init state from DOM & localStorage ---------- */
function loadState(){
  let saved = {}
  try{ saved = JSON.parse(localStorage.getItem('ff_demo_state')||'{}') }catch(e){ saved = {} }
  switches.forEach(s => {
    const key = s.dataset.key
    const on = saved[key] === true
    setSwitch(s, on, false)
  })
  updateUI()
}

/* set switch visual */
function setSwitch(el, on, record=true){
  if(el.classList.contains('disabled')) return
  if(on) el.classList.add('on')
  else el.classList.remove('on')
  const key = el.dataset.key
  state[key] = !!on
  if(record) {
    saveTempLog(`${key} → ${on ? 'Bật' : 'Tắt'}`)
  }
}

/* toggle on click */
switches.forEach(s=>{
  s.addEventListener('click', ()=> {
    if(s.classList.contains('disabled')) {
      saveTempLog(`${s.dataset.key} — Không thể thay đổi (hết hạn)`)
      return
    }
    const newOn = !s.classList.contains('on')
    setSwitch(s, newOn)
    updateUI()
  })
})

/* menu dropdown toggle */
$$('.menu-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const target = btn.dataset.target
    const panel = document.getElementById(target)
    panel.classList.toggle('active')
  })
})

/* save/load/reset */
$('#save-btn').addEventListener('click', ()=>{
  const toSave = {...state}
  localStorage.setItem('ff_demo_state', JSON.stringify(toSave))
  savedStatus.textContent = 'Đã lưu: Có'
  saveTempLog('Cấu hình đã lưu cục bộ')
})

$('#reset-btn').addEventListener('click', ()=>{
  // reset all to off
  switches.forEach(s => setSwitch(s, false))
  localStorage.removeItem('ff_demo_state')
  savedStatus.textContent = 'Đã lưu: Không'
  updateUI()
  saveTempLog('Đặt lại cấu hình')
})

/* update UI list + badges */
function updateUI(){
  const entries = Object.entries(state).filter(([k,v])=>v)
  activeCount.textContent = 'Active: ' + entries.length
  // render list
  if(entries.length === 0){
    statusList.innerHTML = '<div style="color:rgba(230,238,248,0.6)">Chưa bật chức năng nào</div>'
  }else{
    statusList.innerHTML = entries.map(([k])=>`<div style="padding:8px 0;border-bottom:1px dashed rgba(255,255,255,0.03)">${k.replaceAll('.', ' • ')}</div>`).join('')
  }
}

/* log history (local) */
function saveTempLog(text){
  const time = new Date().toLocaleTimeString()
  const line = `<div style="margin-bottom:8px"><strong>[${time}]</strong> ${text}</div>`
  logEl.innerHTML = line + logEl.innerHTML
}

/* Attempt to open Free Fire app (best-effort, may not work on all platforms) */
$('#open-app').addEventListener('click', ()=>{
  saveTempLog('Người dùng nhấn Mở Free Fire')
  // Try common URI schemes / fallback to Play Store / App Store web
  const schemes = [
    'freefire://',
    'freefireth://',
    'garena-free-fire://',
  ]
  for(const s of schemes){
    // try to open; some browsers block but try anyway
    window.location = s
  }
  setTimeout(()=>{
    const isAndroid = /Android/i.test(navigator.userAgent)
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    if(isAndroid){
      saveTempLog('Chuyển hướng đến trang Play Store (dự phòng).')
      window.location = 'https://play.google.com/store/apps/details?id=com.dts.freefireth'
    } else if(isIOS){
      saveTempLog('Chuyển hướng đến App Store (dự phòng).')
      window.location = 'https://apps.apple.com/app/id1300146617'
    } else {
      saveTempLog('Không phát hiện thiết bị di động. Mở trang Play Store làm dự phòng.')
      window.open('https://play.google.com/store/apps/details?id=com.dts.freefireth', '_blank')
    }
  }, 1200)
})

/* small: persist UI animation preference (just demo) */
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden) saveTempLog('Tab ẩn đi')
  else saveTempLog('Tab hiển thị lại')
})

/* initialize */
loadState()
updateUI()
saveTempLog('Giao diện khởi tạo xong — chỉ mô phỏng UI')