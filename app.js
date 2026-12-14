import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getDatabase, ref, get, set, push, update, onValue, query, orderByChild, equalTo
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const $ = id => document.getElementById(id);
let confirmation = null, currentUser = null, currentRole = "member", recaptcha = null;
const show = (id, yes=true) => $(id).classList.toggle("hidden", !yes);
const say = msg => $("notice").textContent = msg;
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rolePath = uid => `roles/${uid}`;

$("when").addEventListener("change", () => show("reservation-time", $("when").value === "reservation"));

$("send-code").onclick = async () => {
  try {
    const phone = $("phone").value.trim();
    if (!/^\+\d{10,15}$/.test(phone)) return say("Telefonu +90 ile başlayacak şekilde yazın.");
    if (!recaptcha) recaptcha = new RecaptchaVerifier(auth, "recaptcha-container", {});
    confirmation = await signInWithPhoneNumber(auth, phone, recaptcha);
    show("verify-area"); say("SMS kodu gönderildi. Telefonunuza gelen kodu yazın.");
  } catch (e) { say("SMS gönderilemedi: " + e.message); }
};

$("verify-code").onclick = async () => {
  try {
    if (!confirmation) return say("Önce SMS kodu isteyin.");
    await confirmation.confirm($("sms-code").value.trim());
    say("Telefon doğrulandı.");
  } catch (e) { say("Kod doğrulanamadı: " + e.message); }
};

onAuthStateChanged(auth, async user => {
  currentUser = user;
  show("login", !user);
  show("account", !!user);
  show("profile", false); show("member-app", false); show("admin-app", false); show("owner-app", false);
  if (!user) { currentRole = "member"; return; }
  $("account-info").textContent = `Giriş yapılan telefon: ${user.phoneNumber || "—"}`;
  try {
    const [roleSnap, memberSnap] = await Promise.all([
      get(ref(db, rolePath(user.uid))), get(ref(db, `members/${user.uid}`))
    ]);
    currentRole = roleSnap.exists() ? roleSnap.val().role : "member";
    const member = memberSnap.val();
    if (currentRole === "owner" || currentRole === "dispatcher") {
      show("admin-app");
      if (currentRole === "owner") { show("owner-app"); listenPending(); }
      listenAdminRequests();
    } else if (!member || member.status !== "approved") {
      show("profile");
      say(member?.status === "pending" ? "Üyelik başvurunuz yönetici onayı bekliyor." : "Devam etmek için üyelik başvurusu gönderin.");
    } else {
      show("member-app"); listenMyRequests();
      say("Üyeliğiniz onaylı. Taksi çağırabilirsiniz.");
    }
  } catch (e) { say("Veritabanına erişilemedi. Firebase kurallarını kurulum dosyasına göre kontrol edin: " + e.message); }
});

$("save-profile").onclick = async () => {
  const name = $("fullname").value.trim();
  if (!name) return say("Adınızı ve soyadınızı yazın.");
  try {
    await set(ref(db, `members/${currentUser.uid}`), {
      name, phone: currentUser.phoneNumber || "", status: "pending", createdAt: Date.now()
    });
    say("Başvurunuz gönderildi. Ana yönetici onayını bekleyin.");
    show("profile", false);
  } catch (e) { say("Başvuru gönderilemedi: " + e.message); }
};

$("create-request").onclick = async () => {
  const pickup = $("pickup").value.trim(), destination = $("destination").value.trim();
  if (!pickup || !destination) return say("Alınacağınız yeri ve varış noktasını yazın.");
  const type = $("when").value;
  const reserveAt = type === "reservation" ? $("reserve-at").value : "";
  if (type === "reservation" && !reserveAt) return say("Rezervasyon tarih ve saatini seçin.");
  try {
    await push(ref(db, "requests"), {
      uid: currentUser.uid, phone: currentUser.phoneNumber || "",
      pickup, destination, type, reserveAt, notes: $("notes").value.trim(),
      status: "new", driver: "", createdAt: Date.now()
    });
    $("pickup").value = ""; $("destination").value = ""; $("notes").value = "";
    say("Taksi talebiniz gönderildi.");
  } catch (e) { say("Talep gönderilemedi: " + e.message); }
};

function listenMyRequests() {
  onValue(query(ref(db, "requests"), orderByChild("uid"), equalTo(currentUser.uid)), snap => {
    const all = snap.val() || {};
    const mine = Object.entries(all).sort((a,b)=>(b[1].createdAt||0)-(a[1].createdAt||0));
    $("my-requests").innerHTML = mine.length ? mine.map(([id,v]) => `<div class="item"><strong>${safe(v.pickup)} → ${safe(v.destination)}</strong><span class="pill">${safe(v.status)}</span><div class="muted">${v.type === "reservation" ? "Rezervasyon: "+safe(v.reserveAt) : "Hemen taksi"}</div>${v.driver ? `<div>Şoför: ${safe(v.driver)}</div>` : ""}</div>`).join("") : '<p class="muted">Henüz çağrınız yok.</p>';
  });
}

function listenAdminRequests() {
  onValue(ref(db, "requests"), snap => {
    const all = snap.val() || {};
    const entries = Object.entries(all).sort((a,b)=>(b[1].createdAt||0)-(a[1].createdAt||0));
    $("admin-requests").innerHTML = entries.length ? entries.map(([id,v]) => `<div class="item">
      <strong>${safe(v.pickup)} → ${safe(v.destination)}</strong>
      <div class="muted">${safe(v.phone)} · ${v.type === "reservation" ? "Rezervasyon: "+safe(v.reserveAt) : "Hemen"} </div>
      <label>Şoför / plaka bilgisi</label><input id="driver-${id}" value="${safe(v.driver||"")}" placeholder="Şoför adı veya plaka">
      <label>Durum</label><select id="status-${id}"><option value="new" ${v.status==="new"?"selected":""}>Yeni</option><option value="assigned" ${v.status==="assigned"?"selected":""}>Taksici atandı</option><option value="completed" ${v.status==="completed"?"selected":""}>Tamamlandı</option><option value="cancelled" ${v.status==="cancelled"?"selected":""}>İptal</option></select>
      <button data-save="${id}">Çağrıyı güncelle</button></div>`).join("") : '<p class="muted">Gelen çağrı bulunmuyor.</p>';
    $("admin-requests").querySelectorAll("[data-save]").forEach(btn => btn.onclick = async () => {
      const id = btn.dataset.save;
      try {
        await update(ref(db, `requests/${id}`), {
          driver: $(`driver-${id}`).value.trim(),
          status: $(`status-${id}`).value,
          updatedAt: Date.now(), updatedBy: currentUser.uid
        });
        say("Çağrı güncellendi.");
      } catch(e) { say("Güncelleme yapılamadı: " + e.message); }
    });
  });
}

function listenPending() {
  onValue(ref(db, "members"), snap => {
    const all = snap.val() || {};
    const pending = Object.entries(all).filter(([,v]) => v.status === "pending");
    $("pending-members").innerHTML = pending.length ? pending.map(([uid,v]) => `<div class="item"><strong>${safe(v.name)}</strong><div class="muted">${safe(v.phone)}</div><button data-approve="${uid}">Üyeliği onayla</button></div>`).join("") : '<p class="muted">Bekleyen başvuru yok.</p>';
    $("pending-members").querySelectorAll("[data-approve]").forEach(btn => btn.onclick = async () => {
      try { await update(ref(db, `members/${btn.dataset.approve}`), {status:"approved", approvedAt:Date.now(), approvedBy:currentUser.uid}); say("Üyelik onaylandı."); }
      catch(e) { say("Onaylanamadı: " + e.message); }
    });
  });
}

$("logout").onclick = () => signOut(auth).catch(e => say(e.message));
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
