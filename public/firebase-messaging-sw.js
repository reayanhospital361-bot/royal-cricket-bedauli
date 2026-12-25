importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");
firebase.initializeApp({"apiKey": "AIzaSyAnz49aedLVsC9sB3E20vXSVNMoWDG-szw", "authDomain": "royal-cricket-bedauli-298c7.firebaseapp.com", "projectId": "royal-cricket-bedauli-298c7", "storageBucket": "royal-cricket-bedauli-298c7.firebasestorage.app", "messagingSenderId": "265791423236", "appId": "1:265791423236:web:1fd1139a5a7a5dc5af0651", "measurementId": "G-L34C11HV43"});
const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "Royal Cricket Bedauli";
  self.registration.showNotification(title, {
    body: payload.notification?.body || "New cricket update",
    icon: "/royal-cricket-logo.png",
    data: payload.data || { url: "/" }
  });
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/";
  event.waitUntil(clients.openWindow(target));
});
