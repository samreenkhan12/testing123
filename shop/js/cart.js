(async function init(){
  await requireRole("user");
  wireLogout();
  renderCart();
})();

async function renderCart(){
  const cart = getCart();
  const ids = Object.keys(cart);
  const wrap = document.getElementById("cartWrap");
  const empty = document.getElementById("cartEmpty");
  const itemsEl = document.getElementById("cartItems");

  if(ids.length === 0){
    wrap.classList.add("hidden");
    empty.classList.remove("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  empty.classList.add("hidden");

  itemsEl.innerHTML = `<div class="center" style="padding:40px; color:var(--bone-dim);">Loading items…</div>`;

  try{
    const products = await Promise.all(ids.map(id=> db.collection("products").doc(id).get()));
    let subtotal = 0;
    itemsEl.innerHTML = products.filter(d=>d.exists).map(d=>{
      const p = { id:d.id, ...d.data() };
      const qty = cart[p.id];
      const lineTotal = Number(p.price) * qty;
      subtotal += lineTotal;
      const img = (p.images && p.images[0]) || "https://via.placeholder.com/100";
      return `
      <div class="cart-item" data-aos="fade-up">
        <img src="${img}" alt="">
        <div>
          <h4>${escapeHtml(p.name)}</h4>
          <div class="muted">${money(p.price)} each</div>
          <div class="qty-box mt-20" style="width:fit-content;">
            <button onclick="updateQty('${p.id}', ${qty-1})">−</button>
            <span>${qty}</span>
            <button onclick="updateQty('${p.id}', ${qty+1})">+</button>
          </div>
        </div>
        <div class="row-end">
          <b>${money(lineTotal)}</b>
          <button class="remove-x" onclick="removeItem('${p.id}')">Remove</button>
        </div>
      </div>`;
    }).join("");

    document.getElementById("sumSubtotal").textContent = money(subtotal);
    document.getElementById("sumTotal").textContent = money(subtotal);
    sessionStorage.setItem("vn_checkout_total", subtotal.toFixed(2));
  }catch(err){
    console.error(err);
    itemsEl.innerHTML = `<p style="color:var(--bone-dim)">Could not load cart items.</p>`;
  }
}

function updateQty(id, qty){
  setCartQty(id, qty);
  renderCart();
}
function removeItem(id){
  removeFromCart(id);
  renderCart();
  toast("Removed from cart", "ok");
}
