let uploadedImages = []; // urls collected for current add/edit
let ALL_PRODUCTS_ADMIN = [];
let ALL_ORDERS_ADMIN = [];

(async function init(){
  const user = await requireRole("admin");
  document.getElementById("adminEmailTag").textContent = user.email;
  wireLogout();
  wireTabs();
  wireModal();
  loadProducts();
  loadOrders();
})();

/* ---------------- Tabs ---------------- */
function wireTabs(){
  document.querySelectorAll(".tab-link").forEach(link=>{
    link.addEventListener("click", (e)=>{
      e.preventDefault();
      document.querySelectorAll(".tab-link").forEach(l=>l.classList.remove("active"));
      link.classList.add("active");
      const tab = link.dataset.tab;
      document.querySelectorAll("[id^='tab-']").forEach(sec=> sec.classList.add("hidden"));
      document.getElementById(`tab-${tab}`).classList.remove("hidden");
      document.getElementById("pageTitle").textContent = link.textContent.trim().replace(/^\S+\s/, "");
      document.getElementById("addProductBtn").classList.toggle("hidden", tab !== "products" && tab !== "dashboard");
    });
  });
}

/* ---------------- Products: load + render ---------------- */
async function loadProducts(){
  try{
    const snap = await db.collection("products").orderBy("createdAt","desc").get();
    ALL_PRODUCTS_ADMIN = snap.docs.map(d=> ({ id:d.id, ...d.data() }));
    renderProductsTable();
    updateDashboardStats();
  }catch(err){
    console.error(err);
    toast("Failed to load products", "err");
  }
}

function renderProductsTable(){
  const body = document.getElementById("productsBody");
  if(ALL_PRODUCTS_ADMIN.length === 0){
    body.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--bone-dim);">No products yet. Click "Add Product" to create one.</td></tr>`;
    return;
  }
  body.innerHTML = ALL_PRODUCTS_ADMIN.map(p=>{
    const img = (p.images && p.images[0]) || "https://via.placeholder.com/48";
    const inStock = Number(p.stock) > 0;
    return `
    <tr>
      <td><img src="${img}" alt=""></td>
      <td><b>${escapeHtml(p.name)}</b></td>
      <td>${escapeHtml(p.category||"—")}</td>
      <td>${money(p.price)}</td>
      <td><span class="badge ${inStock?'in':'out'}">${p.stock ?? 0} ${inStock?'in stock':'out'}</span></td>
      <td>
        <div class="table-actions">
          <button class="icon-btn-sm" title="Edit" onclick="openEditModal('${p.id}')">✏️</button>
          <button class="icon-btn-sm del" title="Delete" onclick="deleteProduct('${p.id}','${escapeHtml(p.name)}')">🗑️</button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

/* ---------------- Orders: load + render ---------------- */
async function loadOrders(){
  try{
    const snap = await db.collection("orders").orderBy("createdAt","desc").get();
    ALL_ORDERS_ADMIN = snap.docs.map(d=> ({ id:d.id, ...d.data() }));
    renderOrdersTable();
    renderRecentOrders();
    updateDashboardStats();
  }catch(err){
    console.error(err);
    toast("Failed to load orders", "err");
  }
}

function renderOrdersTable(){
  const body = document.getElementById("ordersBody");
  if(ALL_ORDERS_ADMIN.length === 0){
    body.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--bone-dim);">No orders yet.</td></tr>`;
    return;
  }
  body.innerHTML = ALL_ORDERS_ADMIN.map(o=>{
    const date = o.createdAt?.toDate ? o.createdAt.toDate().toLocaleDateString() : "—";
    const itemsLabel = (o.items||[]).map(i=>`${i.name} ×${i.qty}`).join(", ");
    return `
    <tr>
      <td>#${o.id.slice(0,8).toUpperCase()}</td>
      <td>${escapeHtml(o.customer?.name||"—")}<br><span style="color:var(--bone-dim); font-size:12px;">${escapeHtml(o.customer?.phone||"")}</span></td>
      <td style="max-width:220px;">${escapeHtml(itemsLabel)}</td>
      <td>${money(o.total)}</td>
      <td>
        <select onchange="updateOrderStatus('${o.id}', this.value)" style="background:var(--charcoal-2); color:var(--bone); border:1px solid var(--line); border-radius:8px; padding:6px 10px; font-size:12.5px;">
          ${["Pending","Confirmed","Out for Delivery","Delivered","Cancelled"].map(s=>`<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`).join("")}
        </select>
      </td>
      <td>${date}</td>
    </tr>`;
  }).join("");
}

function renderRecentOrders(){
  const body = document.getElementById("recentOrdersBody");
  const recent = ALL_ORDERS_ADMIN.slice(0,5);
  if(recent.length === 0){
    body.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:var(--bone-dim);">No orders yet.</td></tr>`;
    return;
  }
  body.innerHTML = recent.map(o=>{
    const date = o.createdAt?.toDate ? o.createdAt.toDate().toLocaleDateString() : "—";
    return `<tr>
      <td>#${o.id.slice(0,8).toUpperCase()}</td>
      <td>${escapeHtml(o.customer?.name||"—")}</td>
      <td>${money(o.total)}</td>
      <td><span class="badge in">${escapeHtml(o.status||"Pending")}</span></td>
      <td>${date}</td>
    </tr>`;
  }).join("");
}

async function updateOrderStatus(orderId, status){
  try{
    await db.collection("orders").doc(orderId).update({ status });
    toast("Order status updated", "ok");
    const o = ALL_ORDERS_ADMIN.find(x=>x.id===orderId);
    if(o) o.status = status;
    renderRecentOrders();
  }catch(err){
    console.error(err);
    toast("Failed to update status", "err");
  }
}

/* ---------------- Dashboard stats ---------------- */
function updateDashboardStats(){
  document.getElementById("statProducts").textContent = ALL_PRODUCTS_ADMIN.length;
  document.getElementById("statOrders").textContent = ALL_ORDERS_ADMIN.length;
  const revenue = ALL_ORDERS_ADMIN.reduce((s,o)=> s + Number(o.total||0), 0);
  document.getElementById("statRevenue").textContent = money(revenue);
  const lowStock = ALL_PRODUCTS_ADMIN.filter(p=> Number(p.stock) <= 0).length;
  document.getElementById("statLowStock").textContent = lowStock;
}

/* ---------------- Modal: Add / Edit Product ---------------- */
function wireModal(){
  const modal = document.getElementById("productModal");
  document.getElementById("addProductBtn").addEventListener("click", openAddModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  modal.addEventListener("click", (e)=>{ if(e.target === modal) closeModal(); });

  const zone = document.getElementById("uploadZone");
  const fileInput = document.getElementById("fileInput");
  zone.addEventListener("click", ()=> fileInput.click());
  zone.addEventListener("dragover", (e)=>{ e.preventDefault(); zone.classList.add("dragover"); });
  zone.addEventListener("dragleave", ()=> zone.classList.remove("dragover"));
  zone.addEventListener("drop", (e)=>{
    e.preventDefault(); zone.classList.remove("dragover");
    handleFiles(e.dataTransfer.files);
  });
  fileInput.addEventListener("change", (e)=> handleFiles(e.target.files));

  document.getElementById("productForm").addEventListener("submit", saveProduct);
}

function openAddModal(){
  document.getElementById("modalTitle").textContent = "Add Product";
  document.getElementById("productForm").reset();
  document.getElementById("editProductId").value = "";
  uploadedImages = [];
  renderUploadPreview();
  document.getElementById("productModal").classList.add("show");
}

function openEditModal(id){
  const p = ALL_PRODUCTS_ADMIN.find(x=>x.id===id);
  if(!p) return;
  document.getElementById("modalTitle").textContent = "Edit Product";
  document.getElementById("editProductId").value = id;
  document.getElementById("pName").value = p.name || "";
  document.getElementById("pPrice").value = p.price || "";
  document.getElementById("pStock").value = p.stock || 0;
  document.getElementById("pCategory").value = p.category || "";
  document.getElementById("pDesc").value = p.description || "";
  uploadedImages = [...(p.images||[])];
  renderUploadPreview();
  document.getElementById("productModal").classList.add("show");
}

function closeModal(){
  document.getElementById("productModal").classList.remove("show");
}

async function handleFiles(fileList){
  const files = Array.from(fileList).filter(f=> f.type.startsWith("image/"));
  if(files.length === 0) return;
  const bar = document.getElementById("uploadBar");
  const fill = document.getElementById("uploadBarFill");
  bar.classList.remove("hidden");

  for(const file of files){
    try{
      const url = await uploadToCloudinary(file, (pct)=>{ fill.style.width = pct + "%"; });
      uploadedImages.push(url);
      renderUploadPreview();
    }catch(err){
      console.error(err);
      toast("Image upload failed — check Cloudinary config", "err");
    }
  }
  bar.classList.add("hidden");
  fill.style.width = "0%";
}

function renderUploadPreview(){
  const preview = document.getElementById("uploadPreview");
  preview.innerHTML = uploadedImages.map((url,i)=>`
    <div class="thumb">
      <img src="${url}">
      <button type="button" onclick="removeUploadedImage(${i})">✕</button>
    </div>`).join("");
}
function removeUploadedImage(i){
  uploadedImages.splice(i,1);
  renderUploadPreview();
}

async function saveProduct(e){
  e.preventDefault();
  const btn = document.getElementById("saveProductBtn");
  btn.disabled = true;
  btn.textContent = "Saving…";

  const id = document.getElementById("editProductId").value;
  const data = {
    name: document.getElementById("pName").value.trim(),
    price: Number(document.getElementById("pPrice").value),
    stock: Number(document.getElementById("pStock").value),
    category: document.getElementById("pCategory").value.trim(),
    description: document.getElementById("pDesc").value.trim(),
    images: uploadedImages,
  };

  try{
    if(id){
      await db.collection("products").doc(id).update(data);
      toast("Product updated", "ok");
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection("products").add(data);
      toast("Product added", "ok");
    }
    closeModal();
    loadProducts();
  }catch(err){
    console.error(err);
    toast("Failed to save product", "err");
  }finally{
    btn.disabled = false;
    btn.textContent = "Save Product";
  }
}

async function deleteProduct(id, name){
  if(!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  try{
    await db.collection("products").doc(id).delete();
    toast("Product deleted", "ok");
    loadProducts();
  }catch(err){
    console.error(err);
    toast("Failed to delete product", "err");
  }
}
