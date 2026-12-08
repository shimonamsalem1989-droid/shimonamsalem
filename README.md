# אמסלם משימות – האפליקציה

אפליקציה משפחתית למשימות, קניות, קופה, מסמכים ולוח מטלות לבנות.
רצה בחינם על GitHub Pages, הנתונים נשמרים ב-Firebase, והמוח הוא Gemini.

## הקמה (פעם אחת)

### 1. Firebase – המקום שבו נשמרים הנתונים
1. נכנסים ל-https://console.firebase.google.com ולוחצים **Create a project**. שם: `amsalem-tasks`. את Google Analytics אפשר לכבות.
2. בתפריט: **Build ← Firestore Database ← Create database**. מיקום `eur3 (europe-west)`, ואז **Start in production mode**.
3. בלשונית **Rules** מוחקים הכל, מדביקים את התוכן של `firestore.rules` ולוחצים **Publish**.
4. גלגל השיניים ← **Project settings ← Your apps ←** אייקון `</>`. שם: `amsalem`, ואז **Register app**.
5. מעתיקים את הבלוק `firebaseConfig = {...}` ומדביקים ב-`firebase-config.js` במקום הערכים שמתחילים ב-`PASTE`.

### 2. GitHub Pages – הכתובת של האפליקציה
בריפו: **Settings ← Pages**. תחת Source: `Deploy from a branch`, בוחרים את הענף ו-`/ (root)` ושומרים.
הכתובת: https://shimonamsalem1989-droid.github.io/shimonamsalem/

### 3. הקישור המשפחתי
לכל משפחה יש קוד ארוך בקישור (`#f=...`). את הקישור המלא שולחים לשירן ולטאבלט של הבנות.
הוא מופיע באפליקציה ב**הגדרות ← הקישור המשפחתי**.

### 4. המוח (Gemini, חינם)
מפתח מ-https://aistudio.google.com/apikey מדביקים ב**הגדרות ← המוח**. הוא נשמר לכל המשפחה.

## איך זה בנוי
`index.html` נבנה מהדף של אמסלם משימות ב-Claude, עם שכבה קטנה (בתחילת הקובץ) שמחליפה את השירותים של Claude:
Firestore במקום מאגר הנתונים, Gemini במקום המוח, וזיהוי הדיבור וההקראה של הדפדפן.
