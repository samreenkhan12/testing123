/* Shared UI helpers used across all pages */

// ---- Loader ----
window.addEventListener("load", ()=>{
  const l = document.getElementById("loader");
  if(l){ setTimeout(()=> l.classList.add("hide"), 400); }
  if(window.AOS) AOS.init({ duration:800, once:true, easing:"ease-out-cubic" });
});

// ---- Navbar scroll state ----
const navbarEl = document.querySelector(".navbar");
if(navbarEl){
  window.addEventListener("scroll", ()=>{
    navbarEl.classList.toggle("scrolled", window.scrollY > 30);
  });
}

// ---- Toasts ----
function toast(msg, type="ok"){
  let holder = document.getElementById("toast-holder");
  if(!holder){
    holder = document.createElement("div");
    holder.id = "toast-holder";
    document.body.appendChild(holder);
  }
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.innerHTML = `<span class="dot"></span><span>${msg}</span>`;
  holder.appendChild(t);
  setTimeout(()=>{
    t.style.transition = "opacity .4s, transform .4s";
    t.style.opacity = "0";
    t.style.transform = "translateX(30px)";
    setTimeout(()=> t.remove(), 400);
  }, 2800);
}

// ---- Cart (localStorage, per-browser) ----
const CART_KEY = "vn_cart";
function getCart(){
  try{ return JSON.parse(localStorage.getItem(CART_KEY)) || {}; }catch(e){ return {}; }
}
function saveCart(cart){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}
function addToCart(productId, qty=1){
  const cart = getCart();
  cart[productId] = (cart[productId] || 0) + qty;
  saveCart(cart);
  toast("Added to cart", "ok");
}
function setCartQty(productId, qty){
  const cart = getCart();
  if(qty <= 0) delete cart[productId];
  else cart[productId] = qty;
  saveCart(cart);
}
function removeFromCart(productId){
  const cart = getCart();
  delete cart[productId];
  saveCart(cart);
}
function clearCart(){ localStorage.removeItem(CART_KEY); updateCartBadge(); }
function cartCount(){
  const cart = getCart();
  return Object.values(cart).reduce((a,b)=>a+b, 0);
}
function updateCartBadge(){
  document.querySelectorAll(".cart-badge").forEach(b=> b.textContent = cartCount());
}
updateCartBadge();

// ---- 3D tilt for product cards ----
function attachTilt(el){
  const inner = el.querySelector(".pcard-inner");
  if(!inner) return;
  el.addEventListener("mousemove", (e)=>{
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    inner.style.transform = `rotateY(${x*10}deg) rotateX(${-y*10}deg)`;
  });
  el.addEventListener("mouseleave", ()=>{
    inner.style.transform = "rotateY(0deg) rotateX(0deg)";
  });
}
function attachTiltToAll(){
  document.querySelectorAll(".pcard").forEach(attachTilt);
}

// ---- Mobile hamburger ----
document.addEventListener("DOMContentLoaded", ()=>{
  const burger = document.querySelector(".hamburger");
  const links = document.querySelector(".nav-links");
  if(burger && links){
    burger.addEventListener("click", ()=> links.classList.toggle("mobile-open"));
  }
});

function money(n){
  return "$" + Number(n).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2});
}
function escapeHtml(str){
  return String(str||"").replace(/[&<>"']/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
}
