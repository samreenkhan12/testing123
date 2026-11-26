let ALL_PRODUCTS = [];

(async function init(){
  const user = await requireRole("user");
  document.getElementById("userEmailTag").textContent = user.email;
  wireLogout();
  loadProducts();
})();

async function loadProducts(){
  const grid = document.getElementById("productGrid");
  const empty = document.getElementById("emptyState");
  try{
    const snap = await db.collection("products").orderBy("createdAt","desc").get();
    ALL_PRODUCTS = snap.docs.map(d=> ({ id:d.id, ...d.data() }));
    document.getElementById("statCount").textContent = ALL_PRODUCTS.length;
    buildFilters();
    renderGrid(ALL_PRODUCTS);
    empty.classList.toggle("hidden", ALL_PRODUCTS.length>0);
  }catch(err){
    console.error(err);
    toast("Could not load products", "err");
  }
}

function buildFilters(){
  const bar = document.getElementById("filterBar");
  const cats = [...new Set(ALL_PRODUCTS.map(p=>p.category).filter(Boolean))];
  bar.innerHTML = `<button class="chip active" data-cat="all">All</button>` +
    cats.map(c=> `<button class="chip" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("");
  bar.querySelectorAll(".chip").forEach(chip=>{
    chip.addEventListener("click", ()=>{
      bar.querySelectorAll(".chip").forEach(c=>c.classList.remove("active"));
      chip.classList.add("active");
      const cat = chip.dataset.cat;
      renderGrid(cat === "all" ? ALL_PRODUCTS : ALL_PRODUCTS.filter(p=>p.category===cat));
    });
  });
}

function renderGrid(products){
  const grid = document.getElementById("productGrid");
  grid.innerHTML = products.map(p=>{
    const img = (p.images && p.images[0]) || "https://via.placeholder.com/400x400?text=No+Image";
    const inStock = Number(p.stock) > 0;
    return `
    <div class="pcard" data-aos="fade-up">
      <div class="pcard-inner" onclick="location.href='product.html?id=${p.id}'" style="cursor:pointer;">
        <div class="pcard-img">
          <img src="${img}" alt="${escapeHtml(p.name)}">
          ${p.category ? `<span class="pcard-tag">${escapeHtml(p.category)}</span>` : ""}
          <span class="pcard-stock ${inStock?'':'out'}">${inStock ? 'In Stock' : 'Sold Out'}</span>
        </div>
        <div class="pcard-body">
          <span class="pcard-cat">${escapeHtml(p.category||"General")}</span>
          <h3>${escapeHtml(p.name)}</h3>
          <div class="pcard-foot">
            <span class="price">${money(p.price)}</span>
            <button class="icon-add" title="Add to cart" onclick="event.stopPropagation(); addToCart('${p.id}',1)" ${inStock?'':'disabled'}>+</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join("");
  attachTiltToAll();
  if(window.AOS) AOS.refreshHard();
}
