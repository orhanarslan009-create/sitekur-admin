            import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
            import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
            import { getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

            const FIREBASE_CONFIG = {"apiKey":"AIzaSyBMO_jNid-4Poit6VEkpAkecT6bAgDiH2I","authDomain":"bio-site-19adb.firebaseapp.com","projectId":"bio-site-19adb","storageBucket":"bio-site-19adb.firebasestorage.app","messagingSenderId":"13489318849","appId":"1:13489318849:android:109c9eae7557fb8fbe5d40"};
            const DATABASE_ID = "ai-studio-android-sitekur-49e7fab2-4b37-4d0d-9564-1acb1f8edc75";
            const FALLBACK_CFG = {
  "brandName": "SiteKur Ortak Admin",
  "ownerName": "Orhan Arslan",
  "tagline": "Tüm siteler için tek merkezi Google Sign-In yönetim portalı",
  "slug": "sitekur-admin",
  "themeKey": "midnight",
  "accentHex": "#6366F1",
  "footerText": "Google hesabınızla güvenli yönetim portalı.",
  "customDomain": "",
  "centralAdminUrl": "",
  "announcementText": "",
  "whatsappNumber": "",
  "logoPath": "",
  "heroImagePath": "",
  "aboutImagePath": "",
  "githubOwner": "",
  "githubRepo": "",
  "home": {
    "badge": "Yeni Nesil SaaS Platformu",
    "title": "Ekibinizi ve iş süreçlerinizi tek panelden hızlandırın",
    "subtitle": "Modern altyapı, otomatik raporlama ve güvenli bulut senkronizasyonu ile büyümeye odaklanın.",
    "ctaText": "Ücretsiz Başla",
    "metric1Value": "12.4K+",
    "metric1Label": "Aktif Kullanıcı",
    "metric2Value": "%99.98",
    "metric2Label": "Çalışma Süresi",
    "metric3Value": "3 dk",
    "metric3Label": "Kurulum Süresi"
  },
  "features": {
    "title": "İşinizi kolaylaştıran güçlü özellikler",
    "subtitle": "Karmaşadan uzak, ekiplerin ilk günden verim alacağı modern araç seti.",
    "feat1Title": "Otomatik İş Akışları",
    "feat1Desc": "Tekrarlayan görevleri akıllı kurallarla otomatikleştirerek her hafta saatler kazanın.",
    "feat2Title": "Canlı Analitik",
    "feat2Desc": "Gelir, dönüşüm ve kullanıcı hareketlerini gerçek zamanlı grafiklerle takip edin.",
    "feat3Title": "Güvenli Bulut Altyapısı",
    "feat3Desc": "Uçtan uca şifreleme ve rol bazlı yetkilendirme ile verileriniz daima güvende.",
    "feat4Title": "Ekip İş Birliği",
    "feat4Desc": "Yorumlar, bildirimler ve paylaşılan çalışma alanlarıyla eşzamanlı çalışın."
  },
  "pricing": {
    "title": "Şeffaf ve esnek fiyatlandırma",
    "subtitle": "İhtiyacınıza göre ölçeklendirin, istediğiniz zaman planınızı değiştirin.",
    "plan1Name": "Başlangıç",
    "plan1Price": "₺0",
    "plan2Name": "Pro",
    "plan2Price": "₺490",
    "plan3Name": "Kurumsal",
    "plan3Price": "Özel"
  },
  "about": {
    "title": "Hikayemiz ve vizyonumuz",
    "subtitle": "Dijital ürünleri herkes için daha erişilebilir ve hızlı kılmak için yola çıktık.",
    "story": "Modern ekiplerin karmaşık araçlar arasında kaybolmadan değer üretmesini hedefliyoruz. Yalın tasarım, yüksek performans ve kullanıcı odaklı mühendislik ilkelerimizle büyümeye devam ediyoruz.",
    "missionTitle": "Misyonumuz",
    "missionText": "Girişimlerin ve şirketlerin fikirlerini günler yerine dakikalar içinde güvenli dijital ürünlere dönüştürmesine yardımcı olmak."
  },
  "contact": {
    "title": "Bizimle iletişime geçin",
    "subtitle": "Sorularınız, demo talepleriniz veya iş birlikleri için size bir mesaj kadar yakınız.",
    "contactEmail": "merhaba@ornek-saas.com",
    "location": "İstanbul, Türkiye",
    "hours": "Hafta içi 09:00 - 18:00"
  }
};

            let auth = null;
            let db = null;
            let currentUser = null;
            let mySites = [];
            let selectedSite = null;
            let stagedImages = {}; // path -> base64 (without prefix)
            let memoryToken = "";

            function showAlert(id, msg, ok) {
              const el = document.getElementById(id);
              if (!el) return;
              el.style.display = "block";
              el.className = "alert-box " + (ok ? "alert-ok" : "alert-err");
              el.textContent = msg;
            }

            function cleanDomain(raw) {
              return String(raw || "").trim().toLowerCase()
                .replace(/^https?:\/\//, "").split("/")[0].split("?")[0].split("#")[0]
                .replace(/\.+$/, "").replace(/\s+/g, "");
            }

            function isValidDomain(d) {
              return d.length <= 120 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d);
            }

            function toSlug(s) {
              const cleaned = String(s || "site").toLowerCase()
                .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
                .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
              return cleaned.length >= 3 ? cleaned : "yeni-site";
            }

            // Initialize Firebase with the named database ID
            try {
              if (!FIREBASE_CONFIG.apiKey || !FIREBASE_CONFIG.projectId) {
                showAlert("authAlert", "Firebase yapılandırması bulunamadı. Lütfen siteyi SiteKur uygulamasından yeniden yayınlayın.", false);
              } else {
                const app = initializeApp(FIREBASE_CONFIG);
                auth = getAuth(app);
                db = DATABASE_ID ? getFirestore(app, DATABASE_ID) : getFirestore(app);

                async function ensureWebUserProfile(user) {
                  const ref = doc(db, "users", user.uid);
                  const snap = await getDoc(ref);
                  const cleanName = String(user.displayName || "Site Sahibi").trim().slice(0, 80) || "Site Sahibi";
                  const cleanEmail = String(user.email || "").trim().slice(0, 160);
                  const rawPhoto = String(user.photoURL || "").trim();
                  const cleanPhoto = rawPhoto.startsWith("https://") ? rawPhoto.slice(0, 500) : "";
                  if (!snap.exists()) {
                    await setDoc(ref, {
                      userId: user.uid,
                      displayName: cleanName,
                      email: cleanEmail,
                      photoUrl: cleanPhoto,
                      githubUsername: "",
                      createdAt: serverTimestamp(),
                      updatedAt: serverTimestamp()
                    });
                    return true;
                  } else {
                    const data = snap.data() || {};
                    const updates = {};
                    if (!String(data.displayName || "").trim()) updates.displayName = cleanName;
                    if (cleanEmail && cleanEmail !== String(data.email || "").trim()) updates.email = cleanEmail;
                    if (cleanPhoto && cleanPhoto !== String(data.photoUrl || "").trim()) updates.photoUrl = cleanPhoto;
                    if (Object.keys(updates).length > 0) {
                      updates.updatedAt = serverTimestamp();
                      await updateDoc(ref, updates);
                    }
                    return false;
                  }
                }

                onAuthStateChanged(auth, async (user) => {
                  currentUser = user;
                  if (!user) {
                    document.getElementById("adminAuthView").style.display = "block";
                    document.getElementById("adminAppView").style.display = "none";
                    return;
                  }
                  document.getElementById("adminAuthView").style.display = "none";
                  document.getElementById("adminAppView").style.display = "block";
                  document.getElementById("activeUserName").textContent = user.displayName || "Google Kullanıcı";
                  document.getElementById("activeUserEmail").textContent = user.email || "";
                  const photoEl = document.getElementById("activeUserPhoto");
                  if (user.photoURL && photoEl) {
                    photoEl.src = user.photoURL;
                    photoEl.style.display = "block";
                  }
                  try {
                    const created = await ensureWebUserProfile(user);
                    if (created) {
                      showAlert("sitesAlert", "Hoş geldiniz! Firebase hesabınız ve profiliniz otomatik kaydedildi.", true);
                    }
                  } catch (profileErr) {
                    console.warn("Otomatik profil kaydı uyarısı:", profileErr);
                  }
                  await loadMySites();
                });
              }
            } catch (e) {
              showAlert("authAlert", "Başlatma hatası: " + (e.message || e), false);
            }

            document.getElementById("googleSignInBtn")?.addEventListener("click", async () => {
              if (!auth) return showAlert("authAlert", "Firebase Auth hazır değil.", false);
              try {
                const provider = new GoogleAuthProvider();
                provider.setCustomParameters({ prompt: "select_account" });
                await signInWithPopup(auth, provider);
              } catch (err) {
                if (err && err.code === "auth/unauthorized-domain") {
                  showAlert("authAlert", "Bu alan adı Firebase Authorized Domains listesinde ekli değil: " + location.hostname + ". Firebase Console → Authentication → Settings → Authorized domains kısmına ekleyin.", false);
                } else {
                  showAlert("authAlert", "Google girişi başarısız: " + (err.message || err), false);
                }
              }
            });

            document.getElementById("logoutBtn")?.addEventListener("click", async () => {
              memoryToken = "";
              stagedImages = {};
              if (auth) await signOut(auth);
            });

            // Tabs
            document.querySelectorAll(".admin-tab[data-panel]").forEach((btn) => {
              btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-panel");
                document.querySelectorAll(".admin-tab[data-panel]").forEach((b) => b.classList.toggle("active", b === btn));
                document.querySelectorAll(".admin-panel").forEach((p) => p.classList.toggle("active", p.id === id));
              });
            });

            async function loadMySites() {
              if (!db || !currentUser) return;
              const colRef = collection(db, "users", currentUser.uid, "sites");
              try {
                const snap = await getDocs(colRef);
                mySites = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
                if (mySites.length > 0) {
                  selectedSite = selectedSite ? (mySites.find(s => s.id === selectedSite.id) || mySites[0]) : mySites[0];
                } else {
                  selectedSite = null;
                }
                renderSites();
                fillEditor();
              } catch (err) {
                showAlert("contentAlert", "Siteler yüklenemedi: " + (err.message || err), false);
              }
            }

            function renderSites() {
              const box = document.getElementById("sitesListContainer");
              if (!box) return;
              box.textContent = "";
              if (mySites.length === 0) {
                const p = document.createElement("p");
                p.style.color = "var(--text-muted)";
                p.textContent = "Google hesabınızda henüz kayıtlı site yok. Sağ üstteki '+ Yeni Site Oluştur' butonuna tıklayın.";
                box.appendChild(p);
                return;
              }
              mySites.forEach((s) => {
                const row = document.createElement("div");
                row.className = "site-list-card" + (selectedSite && selectedSite.id === s.id ? " selected" : "");
                const left = document.createElement("div");
                const title = document.createElement("div");
                title.style.fontWeight = "700";
                title.textContent = s.brandName || "Site";
                const sub = document.createElement("div");
                sub.style.fontSize = "12px";
                sub.style.color = "var(--text-muted)";
                sub.textContent = (s.customDomain || ("/" + (s.slug || "site"))) + " • " + (s.status === "published" ? "Yayında" : "Taslak");
                left.appendChild(title);
                left.appendChild(sub);

                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "btn btn-sm" + (selectedSite && selectedSite.id === s.id ? "" : " btn-ghost");
                btn.textContent = selectedSite && selectedSite.id === s.id ? "Seçili" : "Yönet";
                btn.addEventListener("click", () => {
                  selectedSite = s;
                  renderSites();
                  fillEditor();
                });
                row.appendChild(left);
                row.appendChild(btn);
                box.appendChild(row);
              });
            }

            function fillEditor() {
              const s = selectedSite;
              document.getElementById("ovBrand").textContent = s ? (s.brandName || "") : "—";
              document.getElementById("ovDomain").textContent = s && s.customDomain ? s.customDomain : "Bağlı değil";
              document.getElementById("ovStatus").textContent = s ? (s.status === "published" ? "Yayında" : "Taslak") : "—";
              if (!s) return;
              document.getElementById("edBrand").value = s.brandName || "";
              document.getElementById("edTagline").value = s.tagline || "";
              document.getElementById("edAnnouncement").value = s.announcementText || "";
              document.getElementById("edWhatsapp").value = s.whatsappNumber || "";
              document.getElementById("edHeroTitle").value = (s.pages && s.pages.home && s.pages.home.title) || "";
              document.getElementById("edHeroSub").value = (s.pages && s.pages.home && s.pages.home.subtitle) || "";
              document.getElementById("edContactEmail").value = (s.pages && s.pages.contact && s.pages.contact.contactEmail) || "";
              document.getElementById("edFooter").value = s.footerText || "";
              document.getElementById("domainInput").value = s.customDomain || "";
              if (s.githubOwner && s.githubRepo) {
                document.getElementById("ghRepoInput").value = s.githubOwner + "/" + s.githubRepo;
                document.getElementById("dnsCnameTarget").textContent = s.githubOwner + ".github.io";
              }
              document.querySelectorAll(".swatch-btn").forEach((b) => {
                b.classList.toggle("active", (b.getAttribute("data-hex") || "").toLowerCase() === (s.accentHex || "").toLowerCase());
              });
            }

            document.getElementById("createNewSiteBtn")?.addEventListener("click", async () => {
              if (!db || !currentUser) return;
              const brand = prompt("Yeni site marka adı:", "YeniMarka");
              if (!brand || !brand.trim()) return;
              try {
                const payload = {
                  userId: currentUser.uid,
                  ownerName: currentUser.displayName || "Site Sahibi",
                  brandName: brand.trim().slice(0, 80),
                  tagline: FALLBACK_CFG.tagline || "Modern web sitesi",
                  slug: toSlug(brand),
                  themeKey: "midnight",
                  accentHex: "#6366F1",
                  status: "draft",
                  footerText: (currentUser.displayName || "Site Sahibi") + " tarafından yayınlandı.",
                  customDomain: "",
                  announcementText: FALLBACK_CFG.announcementText || "",
                  whatsappNumber: "",
                  logoPath: "",
                  heroImagePath: "",
                  aboutImagePath: "",
                  galleryPaths: [],
                  githubOwner: "",
                  githubRepo: "",
                  githubRepoUrl: "",
                  githubPagesUrl: "",
                  pages: {
                    home: Object.assign({ metric1Label: "Kullanıcı", metric1Value: "1K+", metric2Label: "Uptime", metric2Value: "%99.9", metric3Label: "Puan", metric3Value: "4.9/5" }, FALLBACK_CFG.home),
                    features: FALLBACK_CFG.features,
                    pricing: {
                      title: FALLBACK_CFG.pricing.title, subtitle: FALLBACK_CFG.pricing.subtitle,
                      plan1Name: "Başlangıç", plan1Price: "₺0", plan1Period: "/ay", plan1Features: "5 sayfa + Google Admin\nSSL Sertifikası",
                      plan2Name: "Pro", plan2Price: "₺490", plan2Period: "/ay", plan2Features: "Özel Domain\nFotoğraf Galerisi",
                      plan3Name: "Kurumsal", plan3Price: "₺1.290", plan3Period: "/ay", plan3Features: "Öncelikli Destek\nÇoklu Site"
                    },
                    about: Object.assign({ highlight1: "Google Admin", highlight2: "Hızlı Altyapı", highlight3: "Özel Domain" }, FALLBACK_CFG.about),
                    contact: Object.assign({ ctaText: "Mesaj Gönder" }, FALLBACK_CFG.contact)
                  },
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp()
                };
                const ref = await addDoc(collection(db, "users", currentUser.uid, "sites"), payload);
                selectedSite = { id: ref.id, ...payload };
                await loadMySites();
              } catch (err) {
                showAlert("contentAlert", "Site oluşturulamadı: " + (err.message || err), false);
              }
            });

            // Accent swatches
            document.querySelectorAll(".swatch-btn").forEach((btn) => {
              btn.addEventListener("click", () => {
                if (selectedSite) selectedSite.accentHex = btn.getAttribute("data-hex") || "#6366F1";
                document.querySelectorAll(".swatch-btn").forEach((b) => b.classList.toggle("active", b === btn));
              });
            });

            // Save content to Firestore
            document.getElementById("saveContentBtn")?.addEventListener("click", async () => {
              if (!db || !currentUser || !selectedSite) return showAlert("contentAlert", "Önce bir site seçin.", false);
              try {
                const pages = JSON.parse(JSON.stringify(selectedSite.pages));
                pages.home.title = document.getElementById("edHeroTitle").value.trim() || pages.home.title;
                pages.home.subtitle = document.getElementById("edHeroSub").value.trim();
                pages.contact.contactEmail = document.getElementById("edContactEmail").value.trim();
                const patch = {
                  brandName: document.getElementById("edBrand").value.trim() || selectedSite.brandName,
                  tagline: document.getElementById("edTagline").value.trim(),
                  announcementText: document.getElementById("edAnnouncement").value.trim().slice(0, 180),
                  whatsappNumber: document.getElementById("edWhatsapp").value.replace(/[^0-9+]/g, "").slice(0, 24),
                  footerText: document.getElementById("edFooter").value.trim(),
                  accentHex: selectedSite.accentHex || "#6366F1",
                  pages,
                  updatedAt: serverTimestamp()
                };
                await updateDoc(doc(db, "users", currentUser.uid, "sites", selectedSite.id), patch);
                Object.assign(selectedSite, patch);
                renderSites();
                fillEditor();
                showAlert("contentAlert", "Değişiklikler Google hesabınızdaki Firestore veritabanına kaydedildi!", true);
              } catch (err) {
                showAlert("contentAlert", "Kaydetme hatası: " + (err.message || err), false);
              }
            });

            // Domain save
            document.getElementById("saveDomainBtn")?.addEventListener("click", async () => {
              if (!db || !currentUser || !selectedSite) return showAlert("domainAlert", "Önce bir site seçin.", false);
              const d = cleanDomain(document.getElementById("domainInput").value);
              if (!isValidDomain(d)) return showAlert("domainAlert", "Geçerli bir domain girin (örn. markam.com).", false);
              try {
                await updateDoc(doc(db, "users", currentUser.uid, "sites", selectedSite.id), {
                  customDomain: d,
                  updatedAt: serverTimestamp()
                });
                selectedSite.customDomain = d;
                renderSites();
                fillEditor();
                showAlert("domainAlert", "Domain hesabınıza kaydedildi: " + d, true);
              } catch (err) {
                showAlert("domainAlert", "Domain kaydedilemedi: " + (err.message || err), false);
              }
            });

            document.getElementById("downloadCnameBtn")?.addEventListener("click", () => {
              const d = cleanDomain(document.getElementById("domainInput").value);
              if (!isValidDomain(d)) return showAlert("domainAlert", "Geçerli bir domain girin.", false);
              const blob = new Blob([d + "\n"], { type: "text/plain" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = "CNAME";
              a.click();
              URL.revokeObjectURL(a.href);
              showAlert("domainAlert", "CNAME dosyası indirildi.", true);
            });

            // Image compression & staging
            async function compressImage(file, maxDim = 1200) {
              return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                  const img = new Image();
                  img.onload = () => {
                    let w = img.width, h = img.height;
                    if (w > maxDim || h > maxDim) {
                      const r = w >= h ? maxDim / w : maxDim / h;
                      w = Math.max(1, Math.round(w * r));
                      h = Math.max(1, Math.round(h * r));
                    }
                    const canvas = document.createElement("canvas");
                    canvas.width = w; canvas.height = h;
                    canvas.getContext("2d").drawImage(img, 0, 0, w, h);
                    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
                    resolve({ dataUrl, b64: dataUrl.split(",")[1] });
                  };
                  img.onerror = reject;
                  img.src = reader.result;
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
              });
            }

            function appendThumb(containerId, dataUrl) {
              const box = document.getElementById(containerId);
              if (!box) return;
              const img = document.createElement("img");
              img.className = "upload-thumb";
              img.src = dataUrl;
              box.appendChild(img);
            }

            function wireSingleUpload(inputId, previewId, path, maxDim) {
              document.getElementById(inputId)?.addEventListener("change", async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const { dataUrl, b64 } = await compressImage(file, maxDim);
                stagedImages[path] = b64;
                document.getElementById(previewId).textContent = "";
                appendThumb(previewId, dataUrl);
                showAlert("mediaAlert", path + " yüklendi! 'Fotoğrafları GitHub'a Yükle' butonuna basarak canlı siteye gönderin.", true);
              });
            }
            wireSingleUpload("uploadLogo", "previewLogo", "images/logo.jpg", 512);
            wireSingleUpload("uploadHero", "previewHero", "images/hero.jpg", 1280);
            wireSingleUpload("uploadAbout", "previewAbout", "images/about.jpg", 1200);

            document.getElementById("uploadGallery")?.addEventListener("change", async (e) => {
              const files = Array.from(e.target.files || []).slice(0, 6);
              document.getElementById("previewGallery").textContent = "";
              for (let i = 0; i < files.length; i++) {
                const { dataUrl, b64 } = await compressImage(files[i], 1200);
                stagedImages["images/gallery-" + (i + 1) + ".jpg"] = b64;
                appendThumb("previewGallery", dataUrl);
              }
              showAlert("mediaAlert", files.length + " galeri fotoğrafı hazırlandı! 'Fotoğrafları GitHub'a Yükle' ile canlıya alın.", true);
            });

            document.getElementById("clearMediaBtn")?.addEventListener("click", () => {
              stagedImages = {};
              ["previewLogo", "previewHero", "previewAbout", "previewGallery"].forEach(id => {
                const el = document.getElementById(id); if (el) el.textContent = "";
              });
              showAlert("mediaAlert", "Hazırlanan fotoğraflar temizlendi.", true);
            });

            async function pushAllToGitHub(alertId) {
              const repoRaw = document.getElementById("ghRepoInput").value.trim();
              const tokInput = document.getElementById("ghTokenInput").value.trim();
              if (tokInput) memoryToken = tokInput;
              if (!repoRaw.includes("/") || !memoryToken) {
                document.querySelector('[data-panel="panelGitHub"]')?.click();
                return showAlert("ghAlert", "Önce GitHub depo (kullanici/depo) ve Token girin.", false);
              }
              const [owner, repo] = repoRaw.split("/").map(s => s.trim());
              const headers = {
                "Authorization": "Bearer " + memoryToken,
                "Accept": "application/vnd.github+json",
                "Content-Type": "application/json"
              };
              const base = "https://api.github.com/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);

              async function upsertBase64(path, b64, msg) {
                let sha = null;
                const g = await fetch(base + "/contents/" + path, { headers });
                if (g.ok) { const j = await g.json(); sha = j.sha || null; }
                const body = { message: msg, content: b64, branch: "main" };
                if (sha) body.sha = sha;
                const p = await fetch(base + "/contents/" + path, { method: "PUT", headers, body: JSON.stringify(body) });
                if (!p.ok) throw new Error(path + " yüklenemedi (" + p.status + ")");
              }

              try {
                showAlert(alertId, "GitHub'a yükleniyor...", true);
                const d = cleanDomain(document.getElementById("domainInput").value || (selectedSite && selectedSite.customDomain) || "");
                if (d && isValidDomain(d)) {
                  await upsertBase64("CNAME", btoa(d + "\n"), "SiteKur Google Admin: CNAME domain bağlandı");
                  await fetch(base + "/pages", { method: "PUT", headers, body: JSON.stringify({ cname: d, source: { branch: "main", path: "/" } }) });
                }
                for (const [imgPath, b64] of Object.entries(stagedImages)) {
                  await upsertBase64(imgPath, b64, "SiteKur Google Admin: " + imgPath + " yüklendi");
                }
                const cfgPayload = JSON.stringify(selectedSite || FALLBACK_CFG, null, 2);
                await upsertBase64("site-config.json", btoa(unescape(encodeURIComponent(cfgPayload))), "SiteKur Google Admin: ayarlar güncellendi");
                document.getElementById("dnsCnameTarget").textContent = owner + ".github.io";
                showAlert(alertId, "Başarılı! Fotoğraflar, domain ve ayarlar canlı GitHub Pages deposuna işlendi.", true);
              } catch (err) {
                showAlert(alertId, "Hata: " + (err.message || err), false);
              }
            }

            document.getElementById("ghPushAllBtn")?.addEventListener("click", () => pushAllToGitHub("ghAlert"));
            document.getElementById("pushMediaGhBtn")?.addEventListener("click", () => pushAllToGitHub("mediaAlert"));
            document.getElementById("pushDomainGhBtn")?.addEventListener("click", () => pushAllToGitHub("domainAlert"));