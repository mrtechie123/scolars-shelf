(async function () {
  const $ = (s) => document.querySelector(s);
  const el = (t, c, x) => {
    const n = document.createElement(t);
    if (c) n.className = c;
    if (x !== undefined) n.textContent = x;
    return n;
  };
  const money = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const COVERS = ["#0f7c78", "#8a3b5c", "#2f5aa8", "#b4541f", "#4b6b2c", "#5a4a9c", "#a1264a", "#1f6f8b"];
  const color = (s) => {
    let h = 0;
    for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return COVERS[h % COVERS.length];
  };

  let cfg = { businessName: "Gautham Enterprise", whatsapp: "", sellerSharePercent: 50 };
  let books = [];
  const state = { q: "", cat: "All", sort: "new" };

  // Load local reviews stored by users
  const STORAGE_KEY = "ge_book_reviews_v1";
  const getLocalReviews = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
    catch { return {}; }
  };
  const saveLocalReview = (bookId, review) => {
    const all = getLocalReviews();
    if (!all[bookId]) all[bookId] = [];
    all[bookId].unshift(review);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  };

  try {
    const [c, b] = await Promise.all([
      fetch("data/config.json").then((r) => r.json()),
      fetch("data/books.json").then((r) => r.json()),
    ]);
    cfg = Object.assign(cfg, c);
    books = b.map((item, idx) => ({
      ...item,
      id: idx,
      description: item.description || `Pre-owned copy of "${item.title}" by ${item.author}. Inspected for clean, readable pages and intact binding. Ideal for ${item.category} students looking for an affordable copy.`,
      reviews: item.reviews || []
    }));
  } catch (e) {
    const m = $("#empty");
    if (m) {
      m.hidden = false;
      m.textContent = "Couldn’t load the books. View through GitHub Pages or a local server.";
    }
  }

  const wa = (text) => "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent(text);
  document.querySelectorAll("[data-biz]").forEach((n) => (n.textContent = cfg.businessName));
  document.querySelectorAll("[data-share]").forEach((n) => (n.textContent = cfg.sellerSharePercent));
  if (cfg.tagline) $("[data-tagline]").textContent = cfg.tagline;
  document.querySelectorAll("[data-wa]").forEach((a) => {
    a.href = wa(a.dataset.msg || "Hi, I have a question about your books.");
    a.target = "_blank";
    a.rel = "noopener";
  });
  $("#yr").textContent = new Date().getFullYear();

  // Decorative Hero Book Spines
  const shelf = $("#shelf");
  if (shelf) {
    for (let i = 0; i < 12; i++) {
      const s = el("div", "spine");
      s.style.height = 70 + ((i * 37) % 100) + "px";
      s.style.background = COVERS[i % COVERS.length];
      s.style.animationDelay = i * 0.25 + "s";
      shelf.appendChild(s);
    }
  }

  // Helper: Combine JSON reviews + localStorage reviews & compute average
  function getBookRatingData(book) {
    const local = getLocalReviews()[book.id] || [];
    const combined = [...local, ...(book.reviews || [])];
    if (!combined.length) return { avg: 0, count: 0, list: [] };
    const sum = combined.reduce((acc, r) => acc + Number(r.rating), 0);
    return {
      avg: (sum / combined.length).toFixed(1),
      count: combined.length,
      list: combined
    };
  }

  const renderStars = (rating) => {
    const full = Math.round(rating);
    return "★".repeat(full) + "☆".repeat(5 - full);
  };

  // Build a clickable Book Card
  function createBookCard(b, delayIndex = 0) {
    const card = el("article", "book" + (b.sold ? " sold" : ""));
    card.style.animationDelay = Math.min(delayIndex * 0.04, 0.35) + "s";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");

    const cv = el("div", "cover");
    cv.style.background = color(b.title);
    if (b.image) {
      const im = el("img");
      im.src = b.image;
      im.alt = b.title + " by " + b.author;
      im.loading = "lazy";
      cv.appendChild(im);
    } else {
      cv.appendChild(el("b", null, b.title));
      cv.appendChild(el("span", null, b.author));
    }
    cv.appendChild(b.sold ? el("div", "stamp", "SOLD") : el("div", "price", money(b.price)));

    const info = el("div", "info");
    info.appendChild(el("div", "card-title", b.title));
    info.appendChild(el("div", "card-author", "by " + b.author));

    const rData = getBookRatingData(b);
    const ratingRow = el("div", "rating-mini");
    if (rData.count > 0) {
      ratingRow.textContent = `${renderStars(rData.avg)} ${rData.avg}`;
      ratingRow.appendChild(el("span", null, `(${rData.count})`));
    } else {
      ratingRow.appendChild(el("span", null, "No reviews yet"));
    }
    info.appendChild(ratingRow);

    const meta = el("div", "meta");
    meta.appendChild(el("span", null, b.category));
    meta.appendChild(
      el("span", "pill" + (b.condition === "Like new" ? " like" : b.condition === "Acceptable" ? " acc" : ""), b.condition)
    );
    info.appendChild(meta);
    info.appendChild(el("div", "view-details-hint", "View details & reviews →"));

    card.append(cv, info);

    const openDetail = () => {
      window.location.hash = `#book/${b.id}`;
    };
    card.onclick = openDetail;
    card.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openDetail();
      }
    };
    return card;
  }

  // Render Home Featured Books
  function renderFeatured() {
    const fg = $("#featuredGrid");
    if (!fg) return;
    fg.innerHTML = "";
    const available = books.filter((b) => !b.sold).slice(-4).reverse();
    available.forEach((b, idx) => fg.appendChild(createBookCard(b, idx)));
  }

  // Render Catalog Grid
  function renderCatalog() {
    const q = state.q.toLowerCase();
    const cats = ["All", ...new Set(books.map((b) => b.category))];
    $("#nAvail").textContent = books.filter((b) => !b.sold).length;
    $("#nSold").textContent = books.filter((b) => b.sold).length;

    const chips = $("#chips");
    chips.innerHTML = "";
    cats.forEach((c) => {
      const b = el("button", "chip", c);
      b.type = "button";
      b.setAttribute("aria-pressed", String(state.cat === c));
      b.onclick = () => { state.cat = c; renderCatalog(); };
      chips.appendChild(b);
    });

    const list = books.filter(
      (b) =>
        (state.cat === "All" || b.category === state.cat) &&
        (b.title + " " + b.author).toLowerCase().includes(q)
    );

    list.sort((a, b) => {
      if (a.sold !== b.sold) return a.sold - b.sold;
      if (state.sort === "low") return a.price - b.price;
      if (state.sort === "high") return b.price - a.price;
      if (state.sort === "rating") return getBookRatingData(b).avg - getBookRatingData(a).avg;
      return b.id - a.id;
    });

    const grid = $("#grid");
    grid.innerHTML = "";
    $("#empty").hidden = list.length > 0 || !books.length;
    list.forEach((b, idx) => grid.appendChild(createBookCard(b, idx)));
  }

  // Render Single Book Detail & Reviews Section
  function renderBookDetail(bookId) {
    const book = books.find((b) => b.id === Number(bookId));
    const container = $("#detailContainer");
    if (!book) {
      container.innerHTML = `<p class="empty">Book not found. <a href="#books">Return to catalog</a>.</p>`;
      return;
    }

    const rData = getBookRatingData(book);
    const pillClass = book.condition === "Like new" ? "like" : book.condition === "Acceptable" ? "acc" : "";
    const waText = `Hi, I am interested in the book “${book.title}” by ${book.author} (${money(book.price)}). Is it still available?`;

    container.innerHTML = `
      <div class="detail-layout">
        <div class="cover detail-cover" style="background: ${color(book.title)}">
          ${book.image
            ? `<img src="${book.image}" alt="${book.title}">`
            : `<b>${book.title}</b><span>${book.author}</span>`}
          ${book.sold ? `<div class="stamp">SOLD</div>` : ""}
        </div>

        <div>
          <div class="detail-badges">
            <span class="pill">${book.category}</span>
            <span class="pill ${pillClass}">Condition: ${book.condition}</span>
            ${book.sold ? `<span class="pill acc">Sold Out</span>` : `<span class="pill like">In Stock (1 Copy)</span>`}
          </div>

          <h2>${book.title}</h2>
          <p class="muted" style="font-size:18px;">by <strong>${book.author}</strong></p>

          <div class="rating-mini" style="font-size:17px; margin-top:8px;">
            ${rData.count > 0
              ? `${renderStars(rData.avg)} <strong>${rData.avg} / 5</strong> <span>(${rData.count} student ${rData.count === 1 ? "review" : "reviews"})</span>`
              : `<span>No reviews yet — be the first to review this title</span>`}
          </div>

          <div class="detail-price">${money(book.price)}</div>

          <div class="detail-desc">
            <strong>About this book & condition:</strong><br>
            ${book.description}
          </div>

          <div class="detail-actions">
            ${book.sold
              ? `<button class="btn" disabled style="background:#9aa3b2;cursor:not-allowed;">Already Sold</button>`
              : `<a class="btn wa" href="${wa(waText)}" target="_blank" rel="noopener">Enquire on WhatsApp</a>`}
            <a class="btn ghost" style="color:var(--ink);border-color:var(--line);" href="#join">Request similar books</a>
          </div>
        </div>
      </div>

      <div class="reviews-box">
        <div>
          <h3>Student Reviews (${rData.count})</h3>
          <div class="review-list" id="reviewList">
            ${rData.list.length
              ? rData.list.map((r) => `
                <div class="review-item">
                  <div class="review-head">
                    <strong>${r.name}</strong>
                    <span class="review-stars">${renderStars(r.rating)}</span>
                  </div>
                  <p style="margin:4px 0;">${r.comment}</p>
                  <span class="review-date">${r.date || "Verified Reader"}</span>
                </div>
              `).join("")
              : `<p class="muted">No reviews written for this book yet.</p>`}
          </div>
        </div>

        <div class="review-form-card">
          <h3>Write a Review</h3>
          <p class="muted" style="font-size:14px;">Read this book before? Share your thoughts to help fellow students.</p>
          <form id="reviewForm">
            <input name="reviewer" placeholder="Your name" required>
            <select name="rating" aria-label="Rating" required>
              <option value="5">★★★★★ (5/5) – Highly recommended</option>
              <option value="4">★★★★☆ (4/5) – Very good</option>
              <option value="3">★★★☆☆ (3/5) – Helpful</option>
              <option value="2">★★☆☆☆ (2/5) – Fair</option>
              <option value="1">★☆☆☆☆ (1/5) – Not recommended</option>
            </select>
            <textarea name="comment" rows="3" placeholder="How helpful was this book for your course or reading?" required></textarea>
            <button class="btn" type="submit">Post Review</button>
          </form>
        </div>
      </div>
    `;

    // Handle new review submission
    $("#reviewForm").onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      const newReview = {
        name: f.reviewer.value.trim(),
        rating: Number(f.rating.value),
        comment: f.comment.value.trim(),
        date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
      };
      saveLocalReview(book.id, newReview);
      renderBookDetail(book.id);
      renderCatalog();
      renderFeatured();
    };
  }

  // Client-Side Router
  function handleRoute() {
    const hash = window.location.hash || "#home";
    const navMenu = $("#mainNav");
    const menuBtn = $("#menuBtn");
    if (navMenu) navMenu.classList.remove("open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");

    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.querySelectorAll("#mainNav a").forEach((a) => a.classList.remove("active"));

    if (hash.startsWith("#book/")) {
      const id = hash.split("/")[1];
      renderBookDetail(id);
      $("#view-detail").classList.add("active");
      document.querySelector('#mainNav a[data-route="books"]')?.classList.add("active");
    } else {
      const routeName = hash.replace("#", "") || "home";
      const targetView = $(`#view-${routeName}`) || $("#view-home");
      targetView.classList.add("active");
      document.querySelector(`#mainNav a[data-route="${routeName}"]`)?.classList.add("active");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Mobile Menu Toggle
  const menuBtn = $("#menuBtn");
  if (menuBtn) {
    menuBtn.onclick = () => {
      const nav = $("#mainNav");
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    };
  }

  // Search, Sort & Join Form Events
  $("#q").oninput = (e) => { state.q = e.target.value; renderCatalog(); };
  $("#sort").onchange = (e) => { state.sort = e.target.value; renderCatalog(); };
  $("#joinForm").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const msg =
      "Hi, I am " + f.who.value.trim() +
      (f.course.value.trim() ? " (" + f.course.value.trim() + ")" : "") +
      ". Please add me to your list" +
      (f.want.value.trim() ? ". I am looking for: " + f.want.value.trim() : "") + ".";
    window.open(wa(msg), "_blank", "noopener");
    f.reset();
  };

  window.addEventListener("hashchange", handleRoute);
  renderFeatured();
  renderCatalog();
  handleRoute();
})();
