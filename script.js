
"use strict";

/* ==========================================
   AMALA DAILY NEEDS
   INTERACTIVE ARROW PARTICLE ENGINE
========================================== */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

/* PARTICLE SYSTEM */

const canvas = $("#particleCanvas");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;
let particles = [];
let animationFrame = 0;
let particleCount = 0;
let constructing = false;
let entered = false;

const MAX_PARTICLES = 450;

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);

  width = window.innerWidth;
  height = window.innerHeight;

  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* SOUND EFFECT */

let audioContext = null;

function playElectricSound() {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) {
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(
      650 + Math.random() * 500,
      audioContext.currentTime
    );

    oscillator.frequency.exponentialRampToValueAtTime(
      120,
      audioContext.currentTime + 0.16
    );

    gain.gain.setValueAtTime(
      0.035,
      audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + 0.17
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.18);

  } catch (error) {
    console.warn("Audio unavailable:", error);
  }
}

/* ARROW PARTICLE */

class ArrowParticle {
  constructor(x, y, targetX = null, targetY = null) {
    this.x = x;
    this.y = y;

    this.vx = (Math.random() - 0.5) * 9;
    this.vy = (Math.random() - 0.5) * 9;

    this.targetX = targetX;
    this.targetY = targetY;

    this.size = 3 + Math.random() * 5;
    this.life = 1;
    this.angle = Math.random() * Math.PI * 2;

    this.speed = 0.04 + Math.random() * 0.04;
    this.trail = [];
    this.phase = Math.random() * Math.PI * 2;
  }

  update() {
    this.trail.push({ x: this.x, y: this.y });

    if (this.trail.length > 5) {
      this.trail.shift();
    }

    if (constructing) {
      if (this.targetX !== null) {
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;

        this.vx += dx * 0.045;
        this.vy += dy * 0.045;

        this.vx *= 0.82;
        this.vy *= 0.82;

        this.x += this.vx;
        this.y += this.vy;
      }
    } else {
      this.vx += Math.sin(this.phase) * 0.06;
      this.vy += Math.cos(this.phase) * 0.06;

      this.vx *= 0.985;
      this.vy *= 0.985;

      this.x += this.vx;
      this.y += this.vy;

      this.phase += 0.025;

      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
    }

    this.angle = Math.atan2(this.vy, this.vx);
  }

  draw() {
    ctx.save();

    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    ctx.shadowBlur = 16;
    ctx.shadowColor = "#aaff00";

    ctx.strokeStyle = `rgba(170,255,0,${this.life})`;
    ctx.fillStyle = `rgba(170,255,0,${this.life})`;

    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.moveTo(-this.size, 0);
    ctx.lineTo(this.size, 0);
    ctx.lineTo(0, -this.size * 0.8);

    ctx.moveTo(this.size, 0);
    ctx.lineTo(0, this.size * 0.8);

    ctx.stroke();

    ctx.restore();

    this.trail.forEach((point, index) => {
      ctx.fillStyle =
        `rgba(170,255,0,${index * 0.035})`;

      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

/* PARTICLE CREATION */

function createParticles(x, y, amount = 20) {
  if (constructing || entered) return;

  const available = MAX_PARTICLES - particles.length;
  const total = Math.min(amount, available);

  for (let i = 0; i < total; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 5 + Math.random() * 35;

    particles.push(
      new ArrowParticle(
        x + Math.cos(angle) * distance,
        y + Math.sin(angle) * distance
      )
    );
  }

  particleCount += total;

  $("#particleCounter").textContent =
    "ARROWS: " + String(particleCount).padStart(3, "0");
}

/* MOUSE AND TOUCH INTERACTION */

canvas.addEventListener("pointerdown", (event) => {
  if (constructing || entered) return;

  const rect = canvas.getBoundingClientRect();

  createParticles(
    event.clientX - rect.left,
    event.clientY - rect.top,
    22
  );

  playElectricSound();
});

/* ANIMATION LOOP */

function animateParticles() {
  ctx.clearRect(0, 0, width, height);

  if (!constructing) {
    ctx.fillStyle = "#aaff00";
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#aaff00";
    ctx.font = "20px Arial";
    ctx.fillText("↗", 0, 0);
    ctx.shadowBlur = 0;
  }

  particles.forEach((particle) => {
    particle.update();
    particle.draw();
  });

  if (constructing) {
    particles = particles.filter((particle) => {
      const dx = particle.x - width / 2;
      const dy = particle.y - height / 2;

      return Math.sqrt(dx * dx + dy * dy) > 12;
    });
  }

  animationFrame = requestAnimationFrame(animateParticles);
}

animateParticles();

/* AUTOMATIC PARTICLE START */

setTimeout(() => {
  if (!constructing && !entered) {
    createParticles(width / 2, height / 2, 30);
  }
}, 500);

/* WEBSITE CONSTRUCTION */

function buildWebsite() {
  if (constructing || entered) return;

  constructing = true;

  $("#intro").classList.add("constructing");
  $("#introStatus").textContent = "CONSTRUCTING WEBSITE...";

  playElectricSound();

  const centerX = width / 2;
  const centerY = height / 2;

  // Add more particles during construction.
  for (let i = 0; i < 100; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 100 + Math.random() * 300;

    const particle = new ArrowParticle(
      centerX + Math.cos(angle) * distance,
      centerY + Math.sin(angle) * distance,
      centerX,
      centerY
    );

    particles.push(particle);
  }

  particles.forEach((particle) => {
    particle.targetX = centerX;
    particle.targetY = centerY;
  });

  // Rapidly converge particles and reveal the website.
  setTimeout(() => {
    entered = true;

    $("#intro").classList.add("finished");
    $("#website").hidden = false;

    document.body.style.overflow = "";

    startReveal();
    updateCart();

    setTimeout(() => {
      $("#intro").style.display = "none";
    }, 950);

    window.scrollTo(0, 0);

  }, 1400);
}

$("#nextBtn").addEventListener("click", buildWebsite);
$("#skipIntro").addEventListener("click", buildWebsite);

/* ==========================================
   SCROLL REVEAL
========================================== */

let revealObserver;

function startReveal() {
  if (!("IntersectionObserver" in window)) {
    $$(".reveal").forEach((item) => {
      item.classList.add("visible");
    });
    return;
  }

  if (revealObserver) revealObserver.disconnect();

  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  $$(".reveal").forEach((item) => {
    if (!item.classList.contains("visible")) {
      revealObserver.observe(item);
    }
  });
}

/* ==========================================
   PRODUCT COLLECTION
========================================== */

const products = [
  { name: "Rice", category: "Groceries", icon: "🌾" },
  { name: "Wheat Flour", category: "Groceries", icon: "🌾" },
  { name: "Toor Dal", category: "Groceries", icon: "🫘" },
  { name: "Sugar", category: "Groceries", icon: "🧂" },
  { name: "Apple", category: "Fruits", icon: "🍎" },
  { name: "Banana", category: "Fruits", icon: "🍌" },
  { name: "Orange", category: "Fruits", icon: "🍊" },
  { name: "Tomato", category: "Vegetables", icon: "🍅" },
  { name: "Carrot", category: "Vegetables", icon: "🥕" },
  { name: "Potato", category: "Vegetables", icon: "🥔" },
  { name: "Milk", category: "Dairy", icon: "🥛" },
  { name: "Butter", category: "Dairy", icon: "🧈" },
  { name: "Biscuits", category: "Snacks", icon: "🍪" },
  { name: "Chips", category: "Snacks", icon: "🍟" },
  { name: "Chocolate", category: "Snacks", icon: "🍫" },
  { name: "Notebook", category: "Stationery", icon: "📒" },
  { name: "Pen", category: "Stationery", icon: "🖊️" },
  { name: "Pencil", category: "Stationery", icon: "✏️" },
  { name: "Floor Cleaner", category: "Household", icon: "🧹" },
  { name: "Cooking Oil", category: "Oils", icon: "🫙" }
];

const productGrid = $("#productGrid");
let currentFilter = "All";
let searchTerm = "";

function renderProducts() {
  const filtered = products.filter((product) => {
    const categoryMatch =
      currentFilter === "All" ||
      product.category === currentFilter;

    const searchMatch =
      (product.name + " " + product.category)
        .toLowerCase()
        .includes(searchTerm);

    return categoryMatch && searchMatch;
  });

  productGrid.innerHTML = "";

  $("#emptyProducts").hidden = filtered.length > 0;

  filtered.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card reveal";

    const image = document.createElement("div");
    image.className = "product-image";

    const label = document.createElement("span");
    label.textContent = product.category.toUpperCase();

    const emoji = document.createElement("div");
    emoji.textContent = product.icon;

    image.append(label, emoji);

    const info = document.createElement("div");
    info.className = "product-info";

    const heading = document.createElement("h3");
    heading.textContent = product.name;

    const description = document.createElement("p");
    description.textContent = "Everyday essential";

    const button = document.createElement("button");
    button.textContent = "EXPLORE / ADD +";

    button.addEventListener("click", () => {
      addToCart(product);
    });

    info.append(heading, description, button);
    card.append(image, info);

    productGrid.appendChild(card);
  });

  if (entered) startReveal();
}

renderProducts();

/* CATEGORY FILTER */

function setFilter(category) {
  currentFilter = category;
  searchTerm = "";

  $("#searchInput").value = "";

  $$(".filter-btn").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.filter === category
    );
  });

  renderProducts();
}

$$(".filter-btn").forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter);
  });
});

$$(".category-card").forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.category);

    $("#shop").scrollIntoView({
      behavior: "smooth"
    });
  });
});

/* SEARCH */

function performSearch() {
  searchTerm = $("#searchInput").value.trim().toLowerCase();
  currentFilter = "All";

  $$(".filter-btn").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.filter === "All"
    );
  });

  $("#searchMessage").textContent = searchTerm
    ? "SEARCH RESULTS FOR: " + $("#searchInput").value
    : "";

  renderProducts();

  $("#shop").scrollIntoView({
    behavior: "smooth"
  });
}

$("#searchBtn").addEventListener("click", performSearch);

$("#searchInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") performSearch();
});

/* VOICE SEARCH */

$("#voiceBtn").addEventListener("click", () => {
  const Recognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!Recognition) {
    showToast("Voice search is not supported in this browser.");
    return;
  }

  const recognition = new Recognition();

  recognition.lang = "en-IN";
  recognition.interimResults = false;

  recognition.onstart = () => {
    showToast("Listening...");
  };

  recognition.onresult = (event) => {
    $("#searchInput").value =
      event.results[0][0].transcript;

    performSearch();
  };

  recognition.onerror = () => {
    showToast("Voice search could not be completed.");
  };

  recognition.start();
});

/* ==========================================
   SHOPPING CART
========================================== */

let cart = [];

function addToCart(product) {
  const existing = cart.find(
    (item) => item.name === product.name
  );

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      ...product,
      quantity: 1
    });
  }

  updateCart();
  showToast(product.name + " added to cart!");
}

function removeFromCart(name) {
  cart = cart.filter((item) => item.name !== name);
  updateCart();
}

function updateCart() {
  const count = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  $("#cartCount").textContent = count;

  const cartItems = $("#cartItems");
  cartItems.innerHTML = "";

  if (cart.length === 0) {
    cartItems.textContent =
      "Your cart is empty. Explore our products!";
  }

  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-item";

    const info = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = item.icon + " " + item.name;

    const details = document.createElement("small");
    details.textContent = "Quantity: " + item.quantity;

    info.append(name, details);

    const remove = document.createElement("button");
    remove.textContent = "REMOVE";

    remove.addEventListener("click", () => {
      removeFromCart(item.name);
    });

    row.append(info, remove);
    cartItems.appendChild(row);
  });

  $("#cartSummary").textContent =
    count + " items selected";
}

$("#cartButton").addEventListener("click", () => {
  $("#cartOverlay").classList.add("open");
});

$("#closeCart").addEventListener("click", () => {
  $("#cartOverlay").classList.remove("open");
});

$("#cartOverlay").addEventListener("click", (event) => {
  if (event.target === $("#cartOverlay")) {
    $("#cartOverlay").classList.remove("open");
  }
});

/* WHATSAPP ORDER */

$("#orderWhatsApp").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("Please add products first.");
    return;
  }

  const orderList = cart.map((item) =>
    item.name + " x " + item.quantity
  ).join("\n");

  const message =
    "Hello AMALA DAILY NEEDS!\n\n" +
    "I would like to enquire about these products:\n\n" +
    orderList +
    "\n\nPlease confirm availability and prices. Thank you!";

  const url =
    "https://wa.me/917845182007?text=" +
    encodeURIComponent(message);

  window.open(url, "_blank", "noopener,noreferrer");
});

/* ==========================================
   MOBILE NAVIGATION
========================================== */

$("#menuBtn").addEventListener("click", () => {
  $("#navigation").classList.toggle("open");
});

$$(".header nav a").forEach((link) => {
  link.addEventListener("click", () => {
    $("#navigation").classList.remove("open");
  });
});

/* ==========================================
   LANGUAGE BUTTON
========================================== */

let tamilMode = false;

const englishNav = [
  "HOME", "SHOP", "CATEGORIES", "HIGHLIGHTS",
  "GAMES", "ABOUT", "CONTACT"
];

const tamilNav = [
  "முகப்பு", "கடை", "வகைகள்", "சிறப்பம்சங்கள்",
  "விளையாட்டுகள்", "எங்களைப் பற்றி", "தொடர்பு"
];

$("#languageBtn").addEventListener("click", () => {
  tamilMode = !tamilMode;

  $$(".header nav a").forEach((link, index) => {
    link.textContent = tamilMode
      ? tamilNav[index]
      : englishNav[index];
  });

  $("#languageBtn").textContent =
    tamilMode ? "ENGLISH" : "தமிழ்";

  $("#searchInput").placeholder = tamilMode
    ? "பொருட்களைத் தேடுங்கள்..."
    : "Search rice, milk, snacks, fruits...";

  showToast(
    tamilMode
      ? "தமிழ் தேர்ந்தெடுக்கப்பட்டது"
      : "English selected"
  );
});

/* ==========================================
   GAME 1 - MEMORY MATCH
========================================== */

const memorySymbols = [
  "🍎", "🍎", "🥛", "🥛",
  "🍪", "🍪", "🍌", "🍌",
  "🥕", "🥕", "🌾", "🌾"
];

let memoryCards = [];
let flippedCards = [];
let matchedPairs = 0;
let memoryLocked = false;

function resetMemoryGame() {
  memoryCards = [...memorySymbols].sort(
    () => Math.random() - 0.5
  );

  flippedCards = [];
  matchedPairs = 0;
  memoryLocked = false;

  $("#memoryStatus").textContent =
    "Find all 6 matching pairs!";

  const board = $("#memoryBoard");
  board.innerHTML = "";

  memoryCards.forEach((symbol) => {
    const tile = document.createElement("button");

    tile.className = "memory-tile";
    tile.textContent = "?";

    tile.addEventListener("click", () => {
      flipMemoryCard(tile, symbol);
    });

    board.appendChild(tile);
  });
}

function flipMemoryCard(tile, symbol) {
  if (
    memoryLocked ||
    tile.classList.contains("matched") ||
    flippedCards.some((card) => card.tile === tile)
  ) return;

  tile.textContent = symbol;

  flippedCards.push({
    tile,
    symbol
  });

  if (flippedCards.length !== 2) return;

  memoryLocked = true;

  const [first, second] = flippedCards;

  if (first.symbol === second.symbol) {
    first.tile.classList.add("matched");
    second.tile.classList.add("matched");

    matchedPairs++;
    flippedCards = [];
    memoryLocked = false;

    $("#memoryStatus").textContent =
      matchedPairs === 6
        ? "AMAZING! ALL PAIRS MATCHED! 🎉"
        : "CORRECT MATCH! KEEP GOING.";

  } else {
    $("#memoryStatus").textContent =
      "TRY ANOTHER PAIR!";

    setTimeout(() => {
      first.tile.textContent = "?";
      second.tile.textContent = "?";

      flippedCards = [];
      memoryLocked = false;
    }, 750);
  }
}

$("#memoryStart").addEventListener("click", () => {
  $("#memoryGame").hidden = false;
  resetMemoryGame();
});

$("#memoryReset").addEventListener("click", resetMemoryGame);

/* ==========================================
   GAME 2 - GROCERY QUIZ
========================================== */

const quizQuestions = [
  {
    question: "Which of these is a dairy product?",
    options: ["Rice", "Milk", "Apple", "Carrot"],
    answer: "Milk"
  },
  {
    question: "Which fruit is usually yellow?",
    options: ["Banana", "Tomato", "Carrot", "Potato"],
    answer: "Banana"
  },
  {
    question: "Which product is used for writing?",
    options: ["Oil", "Milk", "Pen", "Rice"],
    answer: "Pen"
  },
  {
    question: "Which is a vegetable?",
    options: ["Orange", "Carrot", "Chocolate", "Butter"],
    answer: "Carrot"
  },
  {
    question: "Which is commonly used for cooking?",
    options: ["Notebook", "Cooking Oil", "Pencil", "Eraser"],
    answer: "Cooking Oil"
  }
];

let quizIndex = 0;
let quizScore = 0;
let quizAnswered = false;

function startQuiz() {
  quizIndex = 0;
  quizScore = 0;
  quizAnswered = false;

  $("#quizGame").hidden = false;
  $("#quizStart").textContent = "RESTART QUIZ ↗";

  showQuizQuestion();
}

function showQuizQuestion() {
  const question = quizQuestions[quizIndex];

  $("#quizQuestion").textContent =
    "QUESTION " + (quizIndex + 1) + " / " +
    quizQuestions.length + "\n\n" +
    question.question;

  $("#quizResult").textContent = "";
  $("#quizNext").hidden = true;
  $("#quizOptions").innerHTML = "";

  quizAnswered = false;

  question.options.forEach((option) => {
    const button = document.createElement("button");

    button.textContent = option;

    button.addEventListener("click", () => {
      if (quizAnswered) return;

      quizAnswered = true;

      if (option === question.answer) {
        quizScore++;
        $("#quizResult").textContent =
          "CORRECT ANSWER! ✓";
      } else {
        $("#quizResult").textContent =
          "CORRECT ANSWER: " + question.answer;
      }

      $$("#quizOptions button").forEach((choice) => {
        choice.disabled = true;
      });

      $("#quizNext").hidden = false;
    });

    $("#quizOptions").appendChild(button);
  });
}

$("#quizStart").addEventListener("click", startQuiz);

$("#quizNext").addEventListener("click", () => {
  quizIndex++;

  if (quizIndex >= quizQuestions.length) {
    $("#quizQuestion").textContent = "QUIZ COMPLETED!";
    $("#quizOptions").innerHTML = "";

    $("#quizResult").textContent =
      "YOUR SCORE: " +
      quizScore + " / " + quizQuestions.length;

    $("#quizNext").hidden = true;
    return;
  }

  showQuizQuestion();
});

/* ==========================================
   TOAST NOTIFICATION
========================================== */

let toastTimer;

function showToast(message) {
  const toast = $("#toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

/* ==========================================
   INITIALIZATION
========================================== */

$("#year").textContent = new Date().getFullYear();

updateCart();

console.log(
  "AMALA DAILY NEEDS - Website initialized successfully."
);
