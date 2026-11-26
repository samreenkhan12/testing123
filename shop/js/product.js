let CURRENT_PRODUCT = null;
let QTY = 1;

(async function init(){
  await requireRole("user");
  wireLogout();
  const id = new URLSearchParams(location.search).get("id");
  if(!id){ location.href = "index.html"; return; }
  await loadProduct(id);
})();

async function loadProduct(id){
  const wrap = document.getElementById("pdWrap");
  try{
    const doc = await db.collection("products").doc(id).get();
    if(!doc.exists){
      wrap.innerHTML = `<div class="center" style="grid-column:1/-1; padding:80px 0;"><h2>Product not found</h2><a href="index.html" class="btn btn-glow mt-20">Back to Shop</a></div>`;
      return;
    }
    CURRENT_PRODUCT = { id: doc.id, ...doc.data() };
    render();
  }catch(err){
    console.error(err);
    toast("Failed to load product", "err");
  }
}

function render(){
  const p = CURRENT_PRODUCT;
  const images = (p.images && p.images.length) ? p.images : ["https://via.placeholder.com/600x600?text=No+Image"];
  const inStock = Number(p.stock) > 0;
  const wrap = document.getElementById("pdWrap");
  wrap.innerHTML = `
    <div data-aos="fade-right">
      <div class="pd-gallery-main"><img id="mainImg" src="${images[0]}" alt="${escapeHtml(p.name)}"></div>
      ${images.length>1 ? `<div class="pd-thumbs">${images.map((img,i)=>`<img src="${img}" class="${i===0?'active':''}" onclick="swapImg('${img}', this)">`).join("")}</div>` : ""}
    </div>
    <div data-aos="fade-left">
      <div class="eyebrow">${escapeHtml(p.category || "General")}</div>
      <h1>${escapeHtml(p.name)}</h1>
      <div class="pd-rating">★★★★★ <span style="color:var(--bone-dim)">(4.9 · curated pick)</span></div>
      <div class="pd-price">${money(p.price)}</div>
      <p class="pd-desc">${escapeHtml(p.description || "No description provided.")}</p>

      <div class="qty-row">
        <div class="qty-box">
          <button onclick="changeQty(-1)">−</button>
          <span id="qtyVal">1</span>
          <button onclick="changeQty(1)">+</button>
        </div>
        <span style="color:var(--bone-dim); font-size:13px;">${inStock ? Number(p.stock)+' available' : 'Out of stock'}</span>
      </div>

      <div class="pd-actions">
        <button class="btn btn-glow" onclick="addCurrentToCart()" ${inStock?'':'disabled'}>Add to Cart</button>
        <button class="btn btn-gold" onclick="buyNow()" ${inStock?'':'disabled'}>Buy Now</button>
      </div>

      <div class="pd-meta">
        <div><b>Category:</b> ${escapeHtml(p.category || "—")}</div>
        <div><b>Availability:</b> ${inStock ? "In Stock" : "Sold Out"}</div>
        <div><b>Payment:</b> Cash on Delivery only</div>
      </div>
    </div>
  `;
  if(window.AOS) AOS.refreshHard();
}

function swapImg(src, el){
  document.getElementById("mainImg").src = src;
  document.querySelectorAll(".pd-thumbs img").forEach(i=>i.classList.remove("active"));
  el.classList.add("active");
}

function changeQty(delta){
  const max = Number(CURRENT_PRODUCT.stock) || 99;
  QTY = Math.min(max, Math.max(1, QTY + delta));
  document.getElementById("qtyVal").textContent = QTY;
}

function addCurrentToCart(){
  addToCart(CURRENT_PRODUCT.id, QTY);
}

function buyNow(){
  addToCart(CURRENT_PRODUCT.id, QTY);
  location.href = "checkout.html";
}
