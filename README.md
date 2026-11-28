# אמסלם משימות

**האתר:** https://shimonamsalem1989-droid.github.io/shimonamsalem/

רשימת משימות משותפת לשמעון ושירן. כוללת זימון ביומן, סיכום יומי בוואטסאפ, הורדה לאקסל, משימות קבועות ו"מוח" שאפשר לדבר אליו.
הכל רץ על שירותים חינמיים: GitHub Pages לאתר, Firebase לנתונים ו-Gemini למוח.

## הקמה (פעם אחת, בערך 10 דקות)

### 1. Firebase (המאגר שבו נשמרות המשימות)
1. נכנסים ל-https://console.firebase.google.com ולוחצים **Create a project**. שם: `amsalem-tasks`. את Google Analytics אפשר לכבות.
2. בתפריט: **Build ← Firestore Database ← Create database**. בוחרים מיקום `eur3 (europe-west)` ואז **Start in production mode**.
3. בלשונית **Rules** מוחקים את מה שכתוב, מדביקים את התוכן של הקובץ `firestore.rules` ולוחצים **Publish**.
4. בגלגל השיניים: **Project settings ← Your apps ←** אייקון `</>` (Web). שם: `amsalem`. לוחצים **Register app**.
5. מעתיקים את הבלוק `firebaseConfig = {...}` ומדביקים אותו בקובץ `firebase-config.js` במקום הערכים שמתחילים ב-`PASTE`.

הערכים האלה לא סודיים. מה שמגן על הנתונים הוא הקוד הארוך שבקישור המשפחתי.

### 2. GitHub Pages (האתר)
ב-GitHub נכנסים לריפו ובוחרים **Settings ← Pages**. תחת Source בוחרים `Deploy from a branch`, ואז `main` ו-`/ (root)`, ושומרים.
אחרי דקה-שתיים האתר יעלה בכתובת https://shimonamsalem1989-droid.github.io/shimonamsalem/

### 3. הקישור המשפחתי
בכניסה הראשונה האתר יוצר רשימה חדשה ומוסיף לכתובת קוד (`#f=...`).
**את הקישור המלא הזה שולחים לשירן**, יש כפתור בלוח "הקישור המשפחתי", ושומרים אותו במסך הבית בטלפון.
מי שנכנס בלי הקוד מקבל רשימה ריקה וחדשה.

### 4. המוח (Gemini, חינם)
1. נכנסים ל-https://aistudio.google.com/apikey ולוחצים **Create API key**.
2. מדביקים את המפתח באתר, בלוח **"הגדרות המוח"**. הוא נשמר לשניכם.
3. מומלץ: ב-https://console.cloud.google.com/apis/credentials בוחרים את המפתח, ותחת **Application restrictions** בוחרים **Websites** ומוסיפים `https://shimonamsalem1989-droid.github.io/*`. כך המפתח יעבוד רק מהאתר שלכם.

## הקלטה
האתר משתמש בזיהוי הדיבור של הדפדפן, בעברית. זה עובד בכרום (מחשב ואנדרואיד) ובספארי באייפון.
בפעם הראשונה הדפדפן יבקש רשות למיקרופון.

## העברת משימות
בלוח "קובץ אקסל" יש "ייבוא משימות מקובץ JSON". הקובץ צריך להכיל מערך של משימות בצורה `{title, who, due, time, repeat}`.
