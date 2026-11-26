/* Include AFTER firebase-config.js on protected pages.
   requireRole('user')  -> allows only signed-in NON-admin accounts (redirects admins to admin.html)
   requireRole('admin') -> allows only signed-in admin accounts (redirects users to index.html)
   requireRole('any')   -> just requires sign-in, no role check
*/
function requireRole(role){
  return new Promise((resolve)=>{
    auth.onAuthStateChanged((user)=>{
      if(!user){
        window.location.href = "login.html";
        return;
      }
      const admin = isAdminEmail(user.email);
      if(role === "admin" && !admin){
        window.location.href = "index.html";
        return;
      }
      if(role === "user" && admin){
        window.location.href = "admin.html";
        return;
      }
      resolve(user);
    });
  });
}

function wireLogout(selector=".logout-btn"){
  document.querySelectorAll(selector).forEach(btn=>{
    btn.addEventListener("click", async ()=>{
      await auth.signOut();
      window.location.href = "login.html";
    });
  });
}
