// 1. CONTROLE DAS ABAS
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    const targetId = btn.getAttribute("data-tab");
    document.getElementById(targetId).classList.add("active");
  });
});

// 2. QUADRAS DE SBO E AMERICANA
const courts = [
  { id: "sbo-parque-ipes", name: "Parque dos Ipês", city: "Santa Bárbara d'Oeste", lat: -22.7478, lng: -47.4106 },
  { id: "sbo-ginasio-djaniro", name: "Ginásio Municipal Djaniro Pedroso", city: "Santa Bárbara d'Oeste", lat: -22.7545, lng: -47.4148 },
  { id: "ame-centro-civico", name: "Centro Cívico - Quadra Poliesportiva Mário Antonucci", city: "Americana", lat: -22.742198, lng: -47.32257 },
  { id: "sbo-parque-jacarandas", name: "Parque dos Jacarandás", city: "Santa Bárbara d'Oeste", lat: -22.758, lng: -47.405 },
  { id: "sbo-espaco-iraydes", name: "Espaço Iraydes Maria Forster Covolan", city: "Santa Bárbara d'Oeste", lat: -22.741, lng: -47.421 },
  { id: "sbo-parque-paineiras", name: "Parque das Paineiras", city: "Santa Bárbara d'Oeste", lat: -22.747, lng: -47.43 },
  { id: "sbo-jardim-esmeralda", name: "Complexo Esportivo Jardim Esmeralda", city: "Santa Bárbara d'Oeste", lat: -22.766, lng: -47.425 },
  { id: "sbo-jj-bellani", name: "Ginásio Municipal JJ Bellani", city: "Santa Bárbara d'Oeste", lat: -22.76414, lng: -47.41501 },
  { id: "sbo-mirzinho-daniel", name: "Ginásio Municipal Mirzinho Daniel", city: "Santa Bárbara d'Oeste", lat: -22.75, lng: -47.44 },
];

let map;
let infoWindow;

// 3. INICIALIZANDO O MAPA
function initMap() {
  const centerSboAmericana = { lat: -22.745, lng: -47.375 };
  map = new google.maps.Map(document.getElementById("map"), {
    center: centerSboAmericana,
    zoom: 12,
  });

  infoWindow = new google.maps.InfoWindow();
  const courtsList = document.getElementById("courts-list");
  const bookingSelect = document.getElementById("booking-court");

  courts.forEach((court) => {
    const marker = new google.maps.Marker({
      position: { lat: court.lat, lng: court.lng },
      map: map,
      title: court.name,
    });

    marker.addListener("click", () => {
      const courtBookings = bookings.filter((b) => b.court === court.name);

      let bookingsHtml = "<p style='margin-top:6px; color:#666;'>Nenhum jogo marcado ainda.</p>";
      if (courtBookings.length > 0) {
        bookingsHtml =
          "<ul style='margin-top:6px; padding-left:16px;'>" +
          courtBookings
            .map((b) => `<li><strong>${b.date} às ${b.time}</strong> — ${b.players.length} pessoa(s) (${b.organizer})</li>`)
            .join("") +
          "</ul>";
      }

      infoWindow.setContent(`
        <div style="max-width: 240px;">
          <strong>🏀 ${court.name}</strong><br>
          <small>${court.city}</small>
          ${bookingsHtml}
        </div>
      `);
      infoWindow.open(map, marker);
    });

    if (courtsList) {
      const li = document.createElement("li");
      li.innerHTML = `<strong>${court.name}</strong><br><small>${court.city}</small>`;
      li.addEventListener("click", () => {
        map.panTo({ lat: court.lat, lng: court.lng });
        map.setZoom(15);
        google.maps.event.trigger(marker, "click");
      });
      courtsList.appendChild(li);
    }

    if (bookingSelect) {
      const option = document.createElement("option");
      option.value = court.name;
      option.textContent = court.name;
      bookingSelect.appendChild(option);
    }
  });
}

// 4. VARIÁVEIS DE LOGIN
const authModal = document.getElementById("auth-modal");
const openAuthBtn = document.getElementById("open-auth-btn");
const closeAuthBtn = document.getElementById("close-auth-btn");
const logoutBtn = document.getElementById("logout-btn");
const authForm = document.getElementById("auth-form");
const userInfo = document.getElementById("user-info");
const userAvatar = document.getElementById("user-avatar");

let currentUser = null;

// 5. SISTEMA DE HORÁRIOS, RESERVAS E PRESENÇA
const bookingForm = document.getElementById("booking-form");
const bookingsList = document.getElementById("bookings-list");
let bookings = JSON.parse(localStorage.getItem("basquete_bookings")) || [];

function saveBookings() {
  localStorage.setItem("basquete_bookings", JSON.stringify(bookings));
}

function renderBookings() {
  if (!bookingsList) return;
  bookingsList.innerHTML = "";

  bookings.forEach((booking, index) => {
    const card = document.createElement("div");
    card.className = "card";
    const isOwner = currentUser && booking.ownerUid === currentUser.uid;

    const avatarHtml = booking.organizerAvatar
      ? `<img src="${booking.organizerAvatar}" class="avatar" alt="${booking.organizer}" />`
      : "";

    card.innerHTML = `
      <h3>🏀 ${booking.court}</h3>
      <p><strong>Data:</strong> ${booking.date} às ${booking.time}</p>
      <div style="display: flex; align-items: center; gap: 8px;">
        ${avatarHtml}
        <span><strong>Organizador:</strong> ${booking.organizer}</span>
      </div>
      <p><strong>👥 ${booking.players.length} pessoa(s) agendada(s):</strong> ${booking.players.join(", ")}</p>
      <button class="btn-confirm" onclick="confirmPresence(${index})">✅ Eu vou!</button>
      ${isOwner ? `<button class="btn-confirm" style="background-color: #0275d8;" onclick="editBooking(${index})">✏️ Editar</button>` : ""}
      ${isOwner ? `<button class="btn-confirm" style="background-color: #d9534f;" onclick="deleteBooking(${index})">🗑️ Excluir</button>` : ""}
    `;

    bookingsList.appendChild(card);
  });
}

window.confirmPresence = function (index) {
  const playerName = currentUser ? currentUser.name : prompt("Digite seu nome para confirmar presença:");
  if (playerName && playerName.trim() !== "") {
    bookings[index].players.push(playerName.trim());
    saveBookings();
    renderBookings();
  }
};

window.editBooking = function (index) {
  const newDate = prompt("Nova data (AAAA-MM-DD):", bookings[index].date);
  const newTime = prompt("Novo horário (HH:MM):", bookings[index].time);

  if (newDate && newTime) {
    bookings[index].date = newDate.trim();
    bookings[index].time = newTime.trim();
    saveBookings();
    renderBookings();
  }
};

window.deleteBooking = function (index) {
  if (confirm("Tem certeza que deseja excluir esta reserva?")) {
    bookings.splice(index, 1);
    saveBookings();
    renderBookings();
  }
};

if (bookingForm) {
  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const organizer = currentUser ? currentUser.name : document.getElementById("booking-player").value.trim();
    const court = document.getElementById("booking-court").value;
    const date = document.getElementById("booking-date").value;
    const time = document.getElementById("booking-time").value;

    bookings.push({
      organizer,
      organizerAvatar: currentUser && currentUser.avatar ? currentUser.avatar : null,
      ownerUid: currentUser ? currentUser.uid : null,
      court,
      date,
      time,
      players: [organizer],
    });

    saveBookings();
    renderBookings();
    bookingForm.reset();
  });
}

// 6. CHAT & TROCA DE DICAS
const chatForm = document.getElementById("chat-form");
const chatMessages = document.getElementById("chat-messages");
let messages = JSON.parse(localStorage.getItem("basquete_chat")) || [];

function saveMessages() {
  localStorage.setItem("basquete_chat", JSON.stringify(messages));
}

function renderMessages() {
  if (!chatMessages) return;
  chatMessages.innerHTML = "";

  messages.forEach((msg) => {
    const div = document.createElement("div");
    div.className = "chat-msg";
    div.innerHTML = `
      <strong>${msg.author}</strong> <small>[${msg.category} - ${msg.time}]</small>
      <p>${msg.text}</p>
    `;
    chatMessages.appendChild(div);
  });

  chatMessages.scrollTop = chatMessages.scrollHeight;
}

if (chatForm) {
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const author = currentUser ? currentUser.name : document.getElementById("chat-author").value.trim();
    const category = document.getElementById("chat-category").value;
    const text = document.getElementById("chat-text").value.trim();
    const time = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    messages.push({ author, category, text, time });
    saveMessages();
    renderMessages();
    document.getElementById("chat-text").value = "";
  });
}

// 7. GALERIA DE FOTOS E VÍDEOS
const mediaForm = document.getElementById("media-form");
const mediaGallery = document.getElementById("media-gallery");
let mediaItems = JSON.parse(localStorage.getItem("basquete_media")) || [];

function saveMedia() {
  try {
    localStorage.setItem("basquete_media", JSON.stringify(mediaItems));
  } catch (err) {
    alert("Arquivo muito grande para salvar no navegador! Tente um vídeo mais curto ou um link do YouTube.");
  }
}

function getYouTubeEmbedUrl(url) {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

function renderMedia() {
  if (!mediaGallery) return;
  mediaGallery.innerHTML = "";

  mediaItems.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card";

    let mediaHtml = "";
    if (item.kind === "video-file") {
      mediaHtml = `<video src="${item.src}" controls></video>`;
    } else if (item.kind === "youtube") {
      mediaHtml = `<iframe src="${item.src}" frameborder="0" allowfullscreen></iframe>`;
    } else {
      mediaHtml = `<img src="${item.src}" alt="${item.title}" />`;
    }

    card.innerHTML = `${mediaHtml}<h3>${item.title}</h3><small>Por: ${item.author}</small>`;
    mediaGallery.appendChild(card);
  });
}

if (mediaForm) {
  mediaForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const author = currentUser ? currentUser.name : document.getElementById("media-author").value.trim();
    const title = document.getElementById("media-title").value.trim();
    const fileInput = document.getElementById("media-file");
    const urlInput = document.getElementById("media-url").value.trim();

    if (fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = function (event) {
        const kind = file.type.startsWith("video/") ? "video-file" : "image";
        mediaItems.unshift({ author, title, src: event.target.result, kind });
        saveMedia();
        renderMedia();
        mediaForm.reset();
      };
      reader.readAsDataURL(file);
    } else if (urlInput) {
      const ytEmbed = getYouTubeEmbedUrl(urlInput);
      const kind = ytEmbed ? "youtube" : "image";
      mediaItems.unshift({ author, title, src: ytEmbed || urlInput, kind });
      saveMedia();
      renderMedia();
      mediaForm.reset();
    } else {
      alert("Escolha uma foto/vídeo da galeria ou cole um link!");
    }
  });
}

// 8. LOGIN, NOVO CADASTRO E RECUPERAÇÃO DE SENHA (FIREBASE AUTH)
const modeLoginBtn = document.getElementById("mode-login-btn");
const modeRegisterBtn = document.getElementById("mode-register-btn");
const registerFields = document.getElementById("register-fields");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const forgotPasswordBtn = document.getElementById("forgot-password-btn");

let isRegisterMode = false;

function setAuthMode(register) {
  isRegisterMode = register;
  if (register) {
    modeRegisterBtn.classList.add("active");
    modeLoginBtn.classList.remove("active");
    registerFields.style.display = "flex";
    authSubmitBtn.textContent = "Criar Conta";
    forgotPasswordBtn.style.display = "none";
  } else {
    modeLoginBtn.classList.add("active");
    modeRegisterBtn.classList.remove("active");
    registerFields.style.display = "none";
    authSubmitBtn.textContent = "Entrar";
    forgotPasswordBtn.style.display = "inline-block";
  }
}

if (modeLoginBtn) modeLoginBtn.addEventListener("click", () => setAuthMode(false));
if (modeRegisterBtn) modeRegisterBtn.addEventListener("click", () => setAuthMode(true));

function updateAuthUI() {
  if (userInfo && openAuthBtn && logoutBtn) {
    if (currentUser) {
      userInfo.textContent = `Logado como: ${currentUser.name}`;
      openAuthBtn.style.display = "none";
      logoutBtn.style.display = "inline-block";
      if (userAvatar && currentUser.avatar) {
        userAvatar.src = currentUser.avatar;
        userAvatar.style.display = "inline-block";
      } else if (userAvatar) {
        userAvatar.style.display = "none";
      }
    } else {
      userInfo.textContent = "Você não está logado.";
      openAuthBtn.style.display = "inline-block";
      logoutBtn.style.display = "none";
      if (userAvatar) userAvatar.style.display = "none";
    }
  }
  renderBookings();
}

if (openAuthBtn) openAuthBtn.addEventListener("click", () => { setAuthMode(false); authModal.style.display = "flex"; });
if (closeAuthBtn) closeAuthBtn.addEventListener("click", () => (authModal.style.display = "none"));
if (logoutBtn) logoutBtn.addEventListener("click", () => auth.signOut());

auth.onAuthStateChanged((user) => {
  if (user) {
    const savedAvatar = localStorage.getItem(`avatar_${user.uid}`);
    currentUser = {
      name: user.displayName || user.email.split("@")[0],
      contact: user.email,
      uid: user.uid,
      avatar: savedAvatar || null,
    };
  } else {
    currentUser = null;
  }
  updateAuthUI();
});

if (forgotPasswordBtn) {
  forgotPasswordBtn.addEventListener("click", async () => {
    const email = document.getElementById("auth-contact").value.trim();
    if (!email || !email.includes("@")) {
      alert("Digite seu e-mail cadastrado no campo acima para receber o link de recuperação!");
      return;
    }
    try {
      await auth.sendPasswordResetEmail(email);
      alert("E-mail de recuperação enviado! Verifique sua caixa de entrada (e o spam).");
    } catch (err) {
      alert("Erro ao enviar e-mail: " + err.message);
    }
  });
}

if (authForm) {
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("auth-name").value.trim();
    let contact = document.getElementById("auth-contact").value.trim().toLowerCase();
    const password = document.getElementById("auth-password").value;
    const avatarInput = document.getElementById("auth-avatar");

    if (!contact.includes("@")) {
      contact = `${contact}@basquetesbo.com`;
    }

    try {
      if (isRegisterMode) {
        if (!name) {
          alert("Digite seu nome para criar a conta!");
          return;
        }
        const cred = await auth.createUserWithEmailAndPassword(contact, password);
        await cred.user.updateProfile({ displayName: name });

        if (avatarInput && avatarInput.files && avatarInput.files[0]) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            localStorage.setItem(`avatar_${cred.user.uid}`, ev.target.result);
            currentUser = { name, contact, uid: cred.user.uid, avatar: ev.target.result };
            updateAuthUI();
          };
          reader.readAsDataURL(avatarInput.files[0]);
        }
      } else {
        await auth.signInWithEmailAndPassword(contact, password);
      }

      authModal.style.display = "none";
      authForm.reset();
    } catch (err) {
      alert("Erro: " + err.message);
    }
  });
}

// BOTÃO DE INSTALAR APP (PWA)
let deferredPrompt;
const installBtn = document.getElementById("install-app-btn");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (installBtn) installBtn.style.display = "inline-block";
});

if (installBtn) {
  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.style.display = "none";
  });
}

// INICIALIZAÇÃO
renderMessages();
renderMedia();