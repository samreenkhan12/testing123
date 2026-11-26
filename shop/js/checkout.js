let CURRENT_USER = null;

(async function init(){
  CURRENT_USER = await requireRole("user");
  wireLogout();

  const cart = getCart();
  if(Object.keys(cart).length === 0){
    location.href = "cart.html";
    return;
  }
  const total = sessionStorage.getItem("vn_checkout_total") || "0.00";
  document.getElementById("checkoutTotal").textContent = money(total);
})();

document.getElementById("checkoutForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const btn = document.getElementById("placeOrderBtn");
  const msg = document.getElementById("checkoutMsg");
  btn.disabled = true;
  btn.textContent = "Placing order…";

  const details = {
    name: document.getElementById("cName").value.trim(),
    phone: document.getElementById("cPhone").value.trim(),
    address: document.getElementById("cAddress").value.trim(),
    city: document.getElementById("cCity").value.trim(),
    zip: document.getElementById("cZip").value.trim(),
  };

  try{
    const cart = getCart();
    const ids = Object.keys(cart);
    const productDocs = await Promise.all(ids.map(id=> db.collection("products").doc(id).get()));

    const items = productDocs.filter(d=>d.exists).map(d=>{
      const p = d.data();
      return {
        productId: d.id,
        name: p.name,
        price: Number(p.price),
        qty: cart[d.id],
        image: (p.images && p.images[0]) || ""
      };
    });
    const total = items.reduce((sum,i)=> sum + i.price*i.qty, 0);

    const orderRef = await db.collection("orders").add({
      userId: CURRENT_USER.uid,
      userEmail: CURRENT_USER.email,
      customer: details,
      items,
      total,
      paymentMethod: "Cash on Delivery",
      status: "Pending",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // best-effort stock decrement
    await Promise.all(items.map(i=>
      db.collection("products").doc(i.productId).update({
        stock: firebase.firestore.FieldValue.increment(-i.qty)
      }).catch(()=>{})
    ));

    clearCart();
    document.getElementById("formStep").classList.add("hidden");
    document.getElementById("successStep").classList.remove("hidden");
    document.getElementById("orderIdTag").textContent = "#" + orderRef.id.slice(0,8).toUpperCase();
  }catch(err){
    console.error(err);
    msg.textContent = "Could not place order. Please try again.";
    msg.className = "form-msg show err";
    btn.disabled = false;
    btn.textContent = "Place Order (Cash on Delivery)";
  }
});
