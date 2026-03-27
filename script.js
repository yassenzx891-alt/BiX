// --- 1. إعداد تطبيق تليجرام المصغر ---
const tg = window.Telegram.WebApp;
tg.expand(); 

const urlParams = new URLSearchParams(window.location.search);
const userId = urlParams.get('user_id'); 

// تحديد رابط السيرفر تلقائياً
const SERVER_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
    ? 'http://localhost:5000' 
    : 'https://your-render-link.onrender.com'; 

// --- إعدادات الصوت ---
const spinSound = new Audio('https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3'); 

// --- 2. قاموس الترجمة المحدث ---
const translations = {
    en: { online: "Online", offline: "Offline", your_bix: "YOUR BIX", earn_more: "Earn more", earn: "Earn", withdraw: "Withdraw", tasks: "Tasks", rank: "Rank", refs: "Refs", avail_tasks: "AVAILABLE TASKS", join_ch1: "Join BiX Channel", start: "Start", watch_join: "WATCH AND JOIN", referral: "Referral", fair_play: "FAIR PLAY ENFORCED — FAKE INVITES PROHIBITED", invite_earn: "Invite & Earn 🎁", get: "Get", per_ref: "per referral", claim: "CLAIM", your_link: "YOUR REFERRAL LINK", copy: "COPY", nav_home: "HOME", nav_quest: "QUEST", nav_arcade: "ARCADE", nav_network: "NETWORK", nav_account: "ACCOUNT", lucky_wheel: "Lucky Wheel", spin_now: "SPIN NOW", q_all: "All", q_tg: "Telegram", q_social: "Social", q_games: "Games" },
    ar: { online: "متصل", offline: "غير متصل", your_bix: "رصيد BiX", earn_more: "اربح المزيد", earn: "اكسب", withdraw: "سحب", tasks: "المهام", rank: "المركز", refs: "الإحالات", avail_tasks: "المهام المتاحة", join_ch1: "انضم لقناة BiX", start: "ابدأ", watch_join: "شاهد وانضم", referral: "نظام الإحالة", fair_play: "لعب نظيف — الدعوات الوهمية محظورة بشدة", invite_earn: "ادعُ واربح 🎁", get: "احصل على", per_ref: "لكل إحالة ناجحة", claim: "جمع", your_link: "رابط الإحالة الخاص بك", copy: "نسخ الرابط", nav_home: "الرئيسية", nav_quest: "المهام", nav_arcade: "الألعاب", nav_network: "الشبكة", nav_account: "الحساب", lucky_wheel: "عجلة الحظ", spin_now: "لف الآن", q_all: "الكل", q_tg: "تليجرام", q_social: "سوشيال", q_games: "ألعاب" }
};

let currentLang = 'en'; 

// --- 3. تحديث حالة الاتصال ---
function updateStatusUI(isOnline) {
    const dot = document.getElementById('status-dot');
    const text = document.getElementById('status-text');
    if (!dot || !text) return;

    if (isOnline) {
        dot.style.backgroundColor = "#2ecc71";
        dot.style.boxShadow = "0 0 12px #2ecc71, 0 0 5px #2ecc71";
        dot.style.animation = "pulse-green 2s infinite";
    } else {
        dot.style.backgroundColor = "#ff4d4d";
        dot.style.boxShadow = "none";
        dot.style.animation = "none";
    }
    const statusKey = isOnline ? 'online' : 'offline';
    text.innerText = translations[currentLang][statusKey];
}

// --- 4. جلب بيانات المستخدم المحدثة (تشمل الإحالات) ---
async function fetchUserData() {
    if (!userId) { updateStatusUI(false); return; }
    try {
        const response = await fetch(`${SERVER_URL}/api/user/${userId}`);
        if (response.ok) {
            const data = await response.json();
            updateStatusUI(true);
            
            if (data.balance !== undefined) {
                const balanceVal = data.balance.toFixed(2);
                document.getElementById('balance-amount').innerText = balanceVal;
                document.getElementById('usdt-amount').innerText = (data.balance / 1000).toFixed(2);
                document.querySelectorAll('.balance-sync').forEach(el => el.innerText = balanceVal);
                
                // تحديث عدادات الإحالات في Home و Account
                const refCount = data.ref_count || 0;
                if(document.getElementById('ref-count')) document.getElementById('ref-count').innerText = refCount;
                if(document.getElementById('total-refs-count')) document.getElementById('total-refs-count').innerText = refCount;

                document.getElementById('user-id-val').innerText = userId;
                document.getElementById('user-name-display').innerText = tg.initDataUnsafe.user?.first_name || "Guest";
                
                // إعداد رابط الإحالة الحقيقي
                setupReferralUI();
            }
        } else { updateStatusUI(false); }
    } catch (error) { updateStatusUI(false); }
}

// --- 5. إعداد واجهة الإحالات ---
function setupReferralUI() {
    const botUsername = "BiX_Gold_bot"; 
    const refLink = `https://t.me/${botUsername}?start=${userId}`;
    const refLinkElement = document.getElementById('ref-link');
    if (refLinkElement) {
        refLinkElement.innerText = refLink;
    }
}

// --- 6. إضافة الرصيد ---
async function addBalanceToDB(amount) {
    try {
        await fetch(`${SERVER_URL}/api/add_balance`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: parseInt(userId), amount: amount })
        });
        fetchUserData(); 
    } catch (e) { console.error("Update failed"); }
}

// --- 7. منطق عجلة الحظ ---
const canvas = document.getElementById("wheelCanvas");
const ctx = canvas.getContext("2d");
const sectors = [0, 10, 20, 50, 0, 100, 5, 25]; 
const colors = ["#1a1a1a", "#ffcc00", "#1a1a1a", "#ffcc00", "#1a1a1a", "#ffcc00", "#1a1a1a", "#ffcc00"];

function drawWheel() {
    if(!canvas) return;
    const arc = (2 * Math.PI) / sectors.length;
    sectors.forEach((s, i) => {
        ctx.beginPath();
        ctx.fillStyle = colors[i];
        ctx.moveTo(160, 160);
        ctx.arc(160, 160, 150, i * arc, (i + 1) * arc);
        ctx.fill();
        ctx.save();
        ctx.translate(160, 160);
        ctx.rotate(i * arc + arc / 2);
        ctx.fillStyle = colors[i] === "#1a1a1a" ? "#fff" : "#000";
        ctx.font = "bold 16px Inter";
        ctx.textAlign = "center";
        ctx.fillText(s, 100, 5);
        ctx.restore();
    });
}

document.getElementById("spin-btn")?.addEventListener("click", () => {
    const wheelGlow = document.querySelector('.wheel-outer-glow');
    if(wheelGlow) wheelGlow.classList.add('spinning');
    spinSound.currentTime = 0;
    spinSound.play();
    
    let spinAngle = Math.random() * 360 + 1440; 
    canvas.style.transition = "transform 4s cubic-bezier(0.15, 0, 0.15, 1)";
    canvas.style.transform = `rotate(${spinAngle}deg)`;
    if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred('medium');

    setTimeout(() => {
        if(wheelGlow) wheelGlow.classList.remove('spinning');
        spinSound.pause();
        const actualDeg = spinAngle % 360;
        const sectorIndex = Math.floor((360 - actualDeg) / (360 / sectors.length));
        const winAmount = sectors[sectorIndex];
        if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');
        tg.showAlert(currentLang === 'ar' ? `🎉 مبروك! كسبت ${winAmount} BiX` : `🎉 Congrats! You won ${winAmount} BiX`);
        if (winAmount > 0) addBalanceToDB(winAmount);
        canvas.style.transition = "none";
        canvas.style.transform = `rotate(${actualDeg}deg)`;
    }, 4000);
});

// --- 8. نظام الفلترة (Quest) ---
function initQuestFilters() {
    const qTabs = document.querySelectorAll('.q-tab');
    const qTasks = document.querySelectorAll('.quests-wrapper .task-card');

    qTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            qTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const filter = tab.getAttribute('data-filter');
            qTasks.forEach(task => {
                task.style.transition = "all 0.3s ease";
                if (filter === 'all' || task.getAttribute('data-category') === filter) {
                    task.style.display = 'flex';
                    setTimeout(() => task.style.opacity = '1', 10);
                } else {
                    task.style.opacity = '0';
                    setTimeout(() => task.style.display = 'none', 300);
                }
            });
        });
    });
}

// --- 9. تشغيل الأساسيات ---
setLanguage('en'); 
drawWheel();
fetchUserData();
initQuestFilters();
setInterval(fetchUserData, 10000);

function setLanguage(lang) {
    currentLang = lang;
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    if (document.getElementById('lang-btn')) document.getElementById('lang-btn').textContent = lang === 'en' ? 'عربي' : 'EN';
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang][key]) el.innerText = translations[lang][key];
    });
}

document.getElementById('lang-btn')?.addEventListener('click', () => setLanguage(currentLang === 'en' ? 'ar' : 'en'));

document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.nav-item, .tab-pane').forEach(el => el.classList.remove('active'));
        item.classList.add('active');
        const target = item.getAttribute('data-target');
        if(document.getElementById(target)) document.getElementById(target).classList.add('active');
    });
});

// دالة النسخ الاحترافية
window.copyRef = function() {
    const refLink = document.getElementById('ref-link').innerText;
    navigator.clipboard.writeText(refLink).then(() => {
        if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');
        tg.showAlert(currentLang === 'ar' ? "✅ تم النسخ!" : "✅ Copied!");
    });
};