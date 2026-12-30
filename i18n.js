// Languages. Hebrew is the source text; every other language is a dictionary of Hebrew phrase → translation.
// Text on screen, canvas text and the tower voice are translated as they appear, so adding a language = adding a dictionary.
// Keys ending with "~" may be glued to the next Hebrew word (e.g. "פגעת ב~" + "גורד שחקים").
const EN = {
  // ----- menu, title, settings
  'נחיתת חירום': 'Emergency Landing', 'נחיתת': 'Emergency', 'חירום': 'Landing', 'מנוע 2 בוער': 'Engine 2 on fire',
  'שחק': 'Play', 'שלבים': 'Levels', 'עיר אקראית': 'Random city', 'משימות': 'Missions', 'האנגר': 'Hangar', 'הישגים': 'Awards',
  'בחר שלב': 'Choose a level', 'הגדרות': 'Settings', 'סגור': 'Close', 'חזרה': 'Back', 'שוב': 'Again', 'לשלב הבא': 'Next level',
  'כל השלבים': 'All levels', 'עיר חדשה': 'New city', 'טוען…': 'Loading…', 'טוען את העיר והמטוס…': 'Loading the city and the plane…',
  'בונה את העיר…': 'Building the city…', 'שגיאה בטעינה': 'Loading error', 'שגיאה בטעינת המודלים:': 'Error loading models:',
  'צליל: פועל': 'Sound: on', 'צליל: כבוי': 'Sound: off', 'צליל:': 'Sound:', 'צליל': 'Sound', 'פועל': 'on', 'כבוי': 'off', 'מושתק': 'Muted',
  'קול המגדל: פועל': 'Tower voice: on', 'קול המגדל: כבוי': 'Tower voice: off', 'קול המגדל:': 'Tower voice:',
  'גרירה למעלה = טיפוס': 'Drag up = climb', 'גרירה למטה = טיפוס': 'Drag down = climb',
  'יד שמאל': 'Left hand', 'יד ימין': 'Right hand', 'נחיתה': 'Landing', 'במחשב': 'On a computer',
  'גרירה: ימינה/שמאלה להטיה, למעלה לטפס, למטה לרדת': 'Drag: left/right to bank, up to climb, down to descend',
  'מצערת למהירות, וכפתור הגלגלים לפני הנחיתה': 'Throttle for speed, and the gear button before landing',
  'גלגלים למטה, כנפיים ישרות, ירידה רכה – עד 5 מ׳ לשנייה': 'Gear down, wings level, gentle descent – up to 5 m/s',
  'חיצים, W/S למצערת, G לגלגלים, V לתא הטייס': 'Arrows, W/S throttle, G gear, V cockpit',
  'שפה': 'Language',
  // ----- HUD
  'קצב ירידה': 'Sink rate', 'גובה': 'ALT', 'מהירות': 'Speed', 'ירידה': 'Sink', 'למסלול': 'To runway', 'דלק': 'Fuel', 'רוח': 'Wind', 'רוח צד': 'Crosswind',
  'מצערת': 'Throttle', 'גלגלים': 'Gear', 'תא טייס': 'Cockpit', 'מבחוץ': 'Outside', 'על המסלול': 'On runway',
  'גלגלי נחיתה למעלה': 'Landing gear up', 'גלגלי נחיתה למטה': 'Landing gear down', 'גלגלים למטה': 'Gear down',
  'טבעות': 'Rings', 'טבעת': 'Ring', 'אזהרה': 'Warning',
  'מ׳/ש׳': 'm/s', 'מ׳': 'm', 'ק״מ': 'km', 'קשר': 'kt', 'שנ׳': 's', 'ימים': 'days', 'יום': 'day', 'שעות': 'hours',
  'גרור כאן כדי להטות ולטפס': 'Drag here to bank and climb',
  // warnings
  'זהירות!': 'Watch out!', 'המנוע הפגוע לא מאפשר לטפס': "The damaged engine can't climb any higher",
  'מהירות נמוכה – הוסף מצערת!': 'Low speed – add throttle!', 'מהר מדי לנחיתה – הורד מצערת': 'Too fast to land – reduce throttle',
  'מהיר מדי לנחיתה – הורד מצערת': 'Too fast to land – reduce throttle', 'נגמר הדלק – גלוש למסלול': 'Out of fuel – glide to the runway',
  'דלק נמוך': 'Low fuel', 'ירידה מהירה מדי!': 'Sinking too fast!',
  // coach
  'גרור ימינה ושמאלה בצד שמאל של המסך כדי להטות את המטוס': 'Drag left and right on the left side of the screen to bank the plane',
  'גרור למעלה כדי לטפס ולמטה כדי לרדת': 'Drag up to climb and down to descend', 'גרור למטה כדי לטפס ולמעלה כדי לרדת': 'Drag down to climb and up to descend',
  'עוף דרך הטבעות הזהובות – כל טבעת שווה נקודות ודלק': 'Fly through the golden rings – each ring gives points and fuel',
  'המצערת בצד ימין: למעלה מהר יותר, למטה לאט יותר': 'Throttle on the right: up is faster, down is slower',
  'המסלול מתקרב! לחץ על אייקון הגלגלים המהבהב והורד מצערת': 'Runway ahead! Tap the blinking gear icon and reduce throttle',
  'כוון לאורות שליד המסלול: 2 לבנים ו־2 אדומים זו גלישה מושלמת': 'Aim with the lights by the runway: 2 white and 2 red is a perfect glide',
  // crashes
  'התרסקות': 'Crash', 'פגעת ב~': 'You hit ', 'סטית רחוק מדי מהנתיב': 'You strayed too far from the route', 'פספסת את המסלול': 'You missed the runway',
  'התרסקת ברחובות העיר': 'You crashed in the city streets', 'נפלת לים': 'You fell into the sea', 'נחתת מחוץ למסלול': 'You landed off the runway',
  'נחיתת גחון – שכחת להוריד גלגלים': 'Belly landing – you forgot the landing gear', 'נחיתה קשה מדי': 'Landing too hard',
  'הכנף נגעה במסלול': 'The wing hit the runway', 'גלשת מצד הסיפון לים': 'You slid off the deck into the sea', 'יצאת מהמסלול לדשא': 'You ran off the runway onto the grass',
  'עברת את קצה הסיפון': 'You overran the end of the deck', 'גלשת מסוף המסלול': 'You overran the end of the runway',
  'גורד שחקים': 'a skyscraper', 'גשר בין המגדלים': 'a skybridge', 'מנוף בנייה': 'a construction crane', 'מגדל הפיקוח': 'the control tower',
  'מגדל באמצע השדרה': 'a tower in the middle of the avenue', 'נושאת המטוסים': 'the aircraft carrier', 'שער סלע': 'a rock arch', 'רכבל': 'a cable car line',
  'מטען של מנוף': "a crane's load", 'מסוק': 'a helicopter', 'אלבום': 'Album', 'אלבום המדבקות': 'Sticker album', 'מדבקה חדשה!': 'New sticker!', 'אתגר 3 כוכבים:': '3-star challenge:', 'מדבקות באלבום': 'stickers in the album', 'נחיתה ראשונה': 'First landing', 'נחת בשלום בפעם הראשונה': 'Land safely for the first time', 'עשר נחיתות': 'Ten landings', '10 נחיתות מוצלחות': '10 successful landings', 'חמישים נחיתות': 'Fifty landings', '50 נחיתות מוצלחות': '50 successful landings', 'נחיתה ברמת קברניט': 'Land on Captain', 'נחיתה ברמת אס': 'Land on Ace', 'להקה בשמיים': 'Flock in the sky', 'טיפלת בפגיעת ציפורים': 'Handled a bird strike', 'כבאי': 'Firefighter', 'כיבית אש במנוע': 'Put out an engine fire', 'תפסת את הכבל': 'Caught the wire', 'נחיתה על נושאת המטוסים': 'Land on the carrier', 'ינשוף לילה': 'Night owl', 'נחיתת לילה': 'A night landing', 'צי מלא': 'Full fleet', 'כל המטוסים בהאנגר': 'Every plane in the hangar', 'הגעת לדרגת טייס': 'Reach the rank of Pilot', 'אלוף השמיים': 'Sky champion', '3 כוכבים בכל השלבים': '3 stars on every level', '3 כוכבים בשלב': '3 stars on level', 'טורבו-פרופ אזורי': 'Regional turboprop', 'כנף גבוהה ויציבה. איטי ונוח לנחיתה – מעולה להתחלה.': 'High, stable wing. Slow and easy to land – great to start with.', 'ג׳מבו דו-קומתי': 'Double-deck jumbo', 'ענק עם ארבעה מנועים וקומה עליונה. כבד מאוד, אבל הדלק כמעט לא נגמר.': 'A giant with four engines and an upper deck. Very heavy, but the fuel almost never runs out.', 'סילון ספורט': 'Sport jet', 'הכי מהיר וזריז בהאנגר – כנפיים משוכות ומנועים מאחור. דורש ידיים מהירות.': 'The fastest, most agile plane in the hangar – swept wings and rear engines. Needs quick hands.', 'בחר את המטוס': 'Choose this plane', 'קנה ב-': 'Buy for ', 'נבחר ✓': 'Selected ✓', 'תצוגת המטוס': 'Plane preview', 'עיר האגם': 'Lake City', 'הנהר בקניון': 'Canyon River', 'האי הטרופי': 'Tropical Island', 'אזור התעשייה': 'Industrial Zone', 'אגם העיר': 'City Lake', 'זיקוקים מעל האגם': 'Fireworks over the Lake', 'השדרה הופכת לאגם רחב. סירות מפרש עם תרנים גבוהים, גשרונים נמוכים להולכי רגל ומזרקות ענק באמצע המים. שחפים מעל האגם.': 'The avenue turns into a wide lake. Sailboats with tall masts, low footbridges and giant fountains in the middle of the water. Gulls over the lake.', 'נהר מתפתל בין צוקים גבוהים. גשרי אבן, קווי מתח שחוצים את העמק ורוחות קניון שמרימות ומפילות.': 'A river winding between tall cliffs. Stone bridges, power lines across the valley, and canyon winds that lift and drop you.', 'אי צר בין שני ימים, הר געש עשן באופק וסערה טרופית. רוחות חזקות ודליפת דלק.': 'A narrow island between two seas, a smoking volcano on the horizon and a tropical storm. Strong winds and a fuel leak.', 'ארובות ענק עם עשן שמסתיר את הדרך, גשרי צינורות ומנופים. לילה, עשן, אש במנוע וגלגלים תקועים.': 'Giant smokestacks whose smoke hides the way, pipe bridges and cranes. Night, smoke, an engine fire and stuck gear.', 'טיסת לילה מעל האגם בזמן מופע זיקוקים. אורות מסנוורים, רוח וכמעט כל התקלות – הגמר הגדול.': 'A night flight over the lake during a fireworks show. Dazzling lights, wind and almost every failure – the grand finale.', 'תורן של סירה': 'a boat mast', 'גשר להולכי רגל': 'a footbridge', 'מזרקה': 'a fountain', 'גשר אבן': 'a stone bridge', 'עמוד חשמל': 'a power pylon', 'קווי מתח': 'power lines', 'ארובה': 'a smokestack', 'גשר צינורות': 'a pipe bridge', 'נפלת למים': 'You fell into the water', 'המאזנת נתקעת עוד ועוד – הנטייה ימינה מתחזקת לאורך הטיסה. סופת חול, וזרמי חום מעלים ומפילים את המטוס.': 'The aileron keeps jamming – the roll to the right gets stronger all flight long. A sandstorm, and thermals lift and drop the plane.', 'ההגאים איטיים ומגיבים באיחור, והגלגלים יורדים רק במשאבה ידנית. שלג, רוח צד ומנוע מגמגם.': 'The controls are slow and answer late, and the gear only comes down with the hand pump. Snow, crosswind and a sputtering engine.', 'כל התקלות בטיסה אחת: ציפורים, אש, דליפה, מנוע מגמגם, גזירת רוח וגלגלים תקועים – בשדרה צפופה בסערת לילה.': 'Every failure in one flight: birds, fire, a leak, a sputtering engine, wind shear and stuck gear – in a crowded avenue on a stormy night.', 'אחרי העיר – קילומטר של ים פתוח עם ספינות משא ואסדת קידוח בדרך, אובך ורוחות ים. בסוף: סיפון קצר, גלגלים למטה, מהירות נמוכה והכבל יעצור אותך.': 'After the city – a kilometre of open sea with cargo ships and a drilling rig in the way, haze and sea winds. At the end: a short deck, gear down, low speed, and the wire stops you.', 'עמק צר ומתפתל בין צוקים, רכבלים ושערי סלע. גלי הרים מורידים ומרימים את המטוס, וגזירת רוח באמצע העמק.': 'A narrow, winding valley of cliffs, cable cars and rock arches. Mountain waves drop and lift the plane, with wind shear halfway up the valley.', 'רוח חלשה, יותר זמן לתקלות, מדפים אוטומטיים. ללמוד לטוס.': 'Light wind, more time for failures, automatic flaps. Learn to fly.', 'תנאים אמיתיים. נוהלי חירום בכמה צעדים, מדפים ודחף הפוך בידיים שלך.': 'Real conditions. Multi-step emergency procedures; flaps and reverse thrust are up to you.', 'רוח חזקה, פחות זמן, נהלים בסדר מעורבב, בלמי אוויר – ו-3 כוכבים רק עם רשימת תיוג מלאה.': 'Strong wind, less time, shuffled procedures, spoilers – and 3 stars only with a full checklist.', 'איזה טייס אתה?': 'What kind of pilot are you?', 'אפשר לשנות בכל רגע במסך השלבים.': 'You can change it any time on the levels screen.', 'קברניט': 'Captain', 'אס': 'Ace', 'חניך': 'Rookie', 'רמת קושי': 'Difficulty', 'היגוי בהטיית הטלפון: ': 'Tilt steering: ', 'היגוי בהטיית הטלפון:': 'Tilt steering:', 'הטיה': 'Tilt', 'אפשר להפעיל בהגדרות: מטים את הטלפון ימינה ושמאלה כדי להטות את המטוס': 'Turn it on in Settings: tilt the phone left and right to bank the plane', 'הורד מצערת מתחת ל-40%': 'Throttle below 40%', 'ניתוק דלק': 'Fuel cutoff', 'ידית כיבוי': 'Fire handle', 'הצלבת מיכלים': 'Crossfeed tanks', 'הצתה רציפה': 'Continuous ignition', 'משאבות דלק': 'Fuel pumps', 'ידית גלגלי חירום': 'Emergency gear lever', 'מדפים FULL': 'Flaps FULL', 'בלמי אוויר חמושים': 'Spoilers armed', 'בלמי אוויר': 'Spoilers', 'חמוש': 'armed', 'דחף הפוך': 'Reverse thrust', 'מהיר מדי למדפים – הורד מצערת': 'Too fast for flaps – reduce throttle', 'דחף הפוך ובלמי אוויר': 'Reverse & spoilers', 'ספינה': 'a ship', 'אסדת קידוח': 'a drilling rig', 'תחנת רכבת': 'a train station', 'כיפה על גג': 'a rooftop dome', 'רכבת': 'a train', 'מגדל המחט': 'the needle tower', 'מנוף נמל': 'a port crane', 'ערימת מכולות': 'a container stack',
  'שער אבן': 'a stone gate', 'צריח': 'a minaret', 'צינור הרכבת המגנטית': 'the maglev tube', 'גלגל ענק': 'the Ferris wheel',
  // end screen
  'נחתת!': 'Landed!', 'כל הנוסעים בחוץ בשלום.': 'All passengers are out safely.', 'עברת את כל השלבים. כל הכבוד, קפטן!': 'You beat every level. Well done, Captain!',
  'קצב ירידה במגע': 'Sink rate at touchdown', 'סטייה מקו האמצע': 'Off the centreline', 'מגע אחרי הסף': 'Touchdown past threshold', 'דלק שנשאר': 'Fuel left',
  'חירום שטופל': 'Emergencies handled', 'רשימת תיוג': 'Checklist', 'הושלמה (+40)': 'done (+40)', 'לא הושלמה': 'not done', 'זמן טיסה': 'Flight time',
  'ניקוד': 'Score', 'שיא בשלב': 'Level best', 'מטבעות': 'Coins', 'הישגים חדשים': 'New awards', 'שלב': 'Level', 'עיר': 'City',
  // levels, cities, atmospheres
  'מרכז העסקים (Blender)': 'Business District', 'מרכז העסקים': 'Business District', 'עיר החוף': 'Coast City', 'עיר הנמל': 'Port City', 'עיר המדבר': 'Desert City',
  'העיר העתיקה': 'Old Town', 'מעבר הרים': 'Mountain Pass', 'העיר העתידנית': 'Future City',
  'שקיעה': 'Sunset', 'זריחה': 'Sunrise', 'צהריים': 'Noon', 'אובך מדברי': 'Desert haze', 'לילה': 'Night', 'סערה': 'Storm', 'סערת לילה': 'Night storm', 'שלג': 'Snow',
  'מגדל אייפל': 'Iron Lattice Tower', 'מגדל המחט הענק': 'The Giant Needle', 'מגדל השעון': 'Clock Tower', 'מחט החלל': 'Space Needle', 'הגשר התלוי': 'Suspension Bridge',
  'המגדלור': 'Lighthouse', 'כדור פורח': 'Hot-air balloon', 'נושאת מטוסים': 'Aircraft carrier',
  'טיסת היכרות': 'First Flight', 'נעול – עבור את השלב הקודם': 'Locked – beat the previous level', 'טרם נחת': 'not landed yet',
  "המנוע הימני בוער ומושך קצת ימינה. תכיר את השדרה ותנחית.": "The right engine is burning and pulls a little right. Learn the avenue and land.",
  'רוח צד': 'Crosswind', 'משבי רוח דוחפים את המטוס הצידה. תתקן כל הזמן.': 'Gusts push the plane sideways. Keep correcting.',
  'דליפת דלק': 'Fuel leak', 'הדלק נוזל פי שלושה מהר. אין זמן להסס – ישר למסלול.': 'Fuel drains three times faster. No time to waste – straight to the runway.',
  'ערפל כבד': 'Heavy fog', 'הראות כמה מאות מטרים. תסמוך על המכשירים ועל השדרה.': 'Visibility is a few hundred metres. Trust the instruments and the avenue.',
  'מסוקים בשדרה': 'Helicopters in the avenue', 'מסוקי חדשות מרחפים בין המגדלים. תעבור ביניהם.': 'News helicopters hover between the towers. Weave between them.',
  'מאזנת תקועה': 'Stuck aileron', 'המטוס נוטה ימינה מעצמו. צריך להחזיק הגה שמאלה כל הדרך.': 'The plane keeps rolling right. Hold left the whole way.',
  'כשל הידראולי': 'Hydraulic failure', 'ההגאים איטיים והגלגלים יורדים בכוח הכובד – 5 שניות. תוריד מוקדם.': 'Controls are sluggish and the gear drops by gravity – 5 seconds. Lower it early.',
  'הכול ביחד': 'Everything at once', 'אש, דליפה, רוח, ערפל ומסוקים. רק טייסים אמיתיים.': 'Fire, leak, wind, fog and helicopters. Real pilots only.',
  'עמק צר ומתפתל בין צוקים, רכבלים ושערי סלע. רוח הרים חזקה.': 'A narrow winding valley of cliffs, cable cars and rock arches. Strong mountain wind.',
  'אין מסלול – רק סיפון קצר באמצע הים. גלגלים למטה, מהירות נמוכה, והכבל יעצור אותך.': 'No runway – just a short deck at sea. Gear down, low speed, and the wire will stop you.',
  // planes, liveries
  'מטוס נוסעים': 'Airliner', 'סילון פרטי': 'Private jet', 'מטוס מטען ענק': 'Giant cargo plane', 'מאוזן ונוח – מתאים לכל שלב.': 'Balanced and easy – good for every level.',
  'קטן, זריז ומהיר. הדלק נגמר מהר יותר.': 'Small, nimble and fast. Fuel runs out sooner.', 'ענק וכבד – קשה לתמרן בין המגדלים, אבל מלא דלק.': 'Huge and heavy – hard to steer between towers, but lots of fuel.',
  'זריזות': 'Agility', 'נבחר': 'Selected', 'בבעלותך': 'Owned', 'מטוסים': 'Planes', 'צבעים': 'Paint',
  'בחר צבע למטוס. צבעים נעולים נקנים במטבעות שאוספים בטיסות.': 'Pick a paint job. Locked paints are bought with coins collected in flight.',
  'קלאסי': 'Classic', 'חצות': 'Midnight', 'אוקיינוס': 'Ocean', 'יער': 'Forest', 'אש': 'Fire', 'זהב': 'Gold', 'כרום': 'Chrome',
  // achievements
  'הישג חדש': 'New award', 'טבעת ראשונה': 'First ring', 'לעבור דרך טבעת זהב': 'Fly through a golden ring', 'מתחת לקשת': 'Under the arch',
  'לעבור בטבעת שמתחת לאייפל או לגשר התלוי': 'Fly through the ring under the lattice tower or the suspension bridge', 'אספן': 'Collector',
  'לאסוף את כל הטבעות בשלב אחד': 'Collect every ring in one level', 'נוצה': 'Feather', 'לנחות בקצב ירידה של פחות מ־1.5 מ׳ לשנייה': 'Land with a sink rate under 1.5 m/s',
  'על הקו': 'On the line', 'לגעת במסלול פחות ממטר מקו האמצע': 'Touch down less than 1 m from the centreline', 'טייס מושלם': 'Perfect pilot',
  'לקבל 3 כוכבים בשלב': 'Get 3 stars on a level', 'אמיץ': 'Brave', 'לנחות בסערה': 'Land in a storm', 'ינשוף': 'Night owl', 'לנחות בלילה': 'Land at night',
  'נווד': 'Nomad', 'לנחות 5 פעמים בעיר אקראית': 'Land 5 times in a random city', 'קפטן': 'Captain', 'לעבור את כל 8 השלבים': 'Beat all 8 levels',
  'קור רוח': 'Cool head', 'לטפל בתקלת חירום באמצע טיסה': 'Handle an in-flight emergency', 'עשיר': 'Rich', 'לצבור 1,000 מטבעות בסך הכול': 'Earn 1,000 coins in total',
  // emergencies
  'אש מנוע 2': 'Engine 2 fire', 'האש במנוע 2 מתקרבת לכנף. משוך את ידית הכיבוי': 'The engine 2 fire is reaching the wing. Pull the extinguisher handle',
  'מטף': 'Extinguish', 'מנוע 2 מגמגם': 'Engine 2 sputtering', 'המנוע הימני מאבד כוח. החזק את הכפתור כדי להצית אותו מחדש': 'The right engine is losing power. Hold the button to relight it',
  'הצתה מחדש': 'Relight', 'דליפת דלק פתאומית': 'Sudden fuel leak', 'צינור דלק נקרע. סגור את השסתום בהקשה': 'A fuel line burst. Tap to close the valve',
  'סגור שסתום': 'Close valve', 'הגלגלים תקועים!': 'Gear is stuck!', 'ההידראוליקה נכשלה. הקש שוב ושוב כדי לשאוב את הגלגלים למטה': 'Hydraulics failed. Tap again and again to pump the gear down',
  'משאבה ידנית': 'Hand pump', 'פגיעת ציפורים!': 'Bird strike!', 'להקה פגעה במנוע ימין. החזק את הכפתור כדי לאזן את המנוע': 'A flock hit the right engine. Hold the button to balance it',
  'איזון מנוע': 'Balance engine', 'גזירת רוח!': 'Wind shear!', 'זרם יורד חזק. מצערת מלאה ואף מעט למעלה': 'Strong downdraft. Full throttle and nose slightly up',
  'האש מתפשטת!': 'The fire is spreading!', 'לפני נחיתה': 'Before landing', 'תקלות': 'failures',
  // tower radio
  'מגדל לטיסת חירום: ראינו אש במנוע אחת. טוס לאורך השדרה, המסלול פנוי בשבילך.': 'Tower to emergency flight: we see fire on engine one. Follow the avenue, the runway is clear for you.',
  'מגדל: נושאת המטוסים מוכנה לקלוט אותך. טוס מעל העיר אל הים.': 'Tower: the carrier is ready for you. Fly over the city out to sea.',
  'מגדל: בדיקת קשר, שומע אותך.': 'Tower: radio check, reading you.', 'מגדל: אתה מורשה לנחות במסלול 27.': 'Tower: you are cleared to land runway 27.',
  'מגדל: הסיפון פנוי. גלגלים למטה ותפוס את הכבל.': 'Tower: deck is clear. Gear down and catch the wire.',
  'מגדל: נחיתה יפה! צוותי החירום בדרך אליך.': 'Tower: nice landing! Emergency crews are on their way.',
  'מגדל: האש במנוע אחת גדלה! הפעל מטף עכשיו!': 'Tower: the engine one fire is growing! Extinguish it now!', 'מגדל: האש כבויה. מצוין.': 'Tower: fire is out. Excellent.',
  'מגדל: אנחנו רואים ירידה בכוח של מנוע שתיים.': 'Tower: we see engine two losing power.', 'מגדל: מנוע שתיים חזר. עבודה טובה.': 'Tower: engine two is back. Good job.',
  'מגדל: מנוע שתיים בחצי כוח. אתה עדיין יכול לנחות.': 'Tower: engine two at half power. You can still land.',
  'מגדל: אתה מאבד דלק מהר!': 'Tower: you are losing fuel fast!', 'מגדל: הדליפה נעצרה.': 'Tower: the leak has stopped.',
  'מגדל: הדליפה ממשיכה, תנחית בהקדם.': 'Tower: the leak continues, land as soon as possible.',
  'מגדל: אנחנו לא רואים את הגלגלים שלך יורדים. נסה משאבה ידנית.': "Tower: we don't see your gear coming down. Try the hand pump.",
  'מגדל: שלושה ירוקים, הגלגלים נעולים.': 'Tower: three green, gear is locked.', 'מגדל: הגלגלים עדיין לא נעולים!': 'Tower: gear is still not locked!',
  'מגדל: דיווח על להקת ציפורים בנתיב שלך! היזהר.': 'Tower: birds reported on your path! Careful.', 'מגדל: יפה, המנוע מאוזן.': 'Tower: nice, the engine is balanced.',
  'מגדל: הכנף ניזוקה, המטוס ימשוך הצידה.': 'Tower: the wing is damaged, the plane will pull sideways.',
  'מגדל: התראת גזירת רוח בגישה למסלול!': 'Tower: wind shear alert on approach!', 'מגדל: יצאת מזה יפה.': 'Tower: nicely recovered.',
  'מגדל: איבדת גובה, היזהר.': 'Tower: you lost altitude, careful.', 'מגדל: המנוע הימני חלש, שמור על מהירות.': 'Tower: the right engine is weak, keep your speed up.',
  'מגדל:': 'Tower:',
  // career & missions
  'הקריירה שלי': 'My career', 'רמה': 'Lv', 'צוער': 'Cadet', 'חניך טיסה': 'Flight trainee', 'טייס משנה': 'First officer', 'טייס': 'Pilot', 'קפטן בכיר': 'Senior captain',
  'מפקד טייסת': 'Squadron leader', 'אגדת שמיים': 'Sky legend', 'הדרגה הבאה:': 'Next rank:', 'ברמה': 'at Lv', 'הגעת לדרגה הגבוהה ביותר': 'You reached the top rank',
  'יומן טיסות': 'Flight log', 'שיאים בשלבים': 'Level records', 'טיסות': 'Flights', 'נחיתות מוצלחות': 'Successful landings', 'נוסעים שהצלת': 'Passengers saved',
  'תקלות שטופלו': 'Failures handled', 'הנחיתה הכי רכה': 'Softest landing', 'הכי קרוב לקו האמצע': 'Closest to centreline', 'טבעות שנאספו': 'Rings collected',
  'ק״מ באוויר': 'km flown', 'שעות טיסה': 'Flight hours', 'כוכבים בשלבים': 'Level stars', 'משימות יומיות': 'Daily missions',
  'בצע 3 נחיתות': 'Make 3 landings', 'אסוף 12 טבעות': 'Collect 12 rings', 'נחיתה רכה – פחות מ־2 מ׳ לשנייה': 'Soft landing – under 2 m/s',
  'נחת פחות מ־2 מ׳ מקו האמצע': 'Land within 2 m of the centreline', 'נחת עם יותר מ־40% דלק': 'Land with more than 40% fuel', 'טפל ב־2 תקלות חירום': 'Handle 2 emergencies',
  'נחת בעיר אקראית': 'Land in a random city', 'קבל 3 כוכבים בשלב': 'Get 3 stars on a level', 'נחת בלילה או בסערה': 'Land at night or in a storm',
  'השלם את רשימת התיוג ונחת': 'Complete the checklist and land', 'טוס 12 ק״מ בסך הכול': 'Fly 12 km in total', '2 נחיתות ברצף בלי התרסקות': '2 landings in a row without crashing',
  'הושלמה': 'Done', 'בונוס: כל שלוש המשימות': 'Bonus: all three missions', 'נאסף היום': 'Collected today', 'כולל תוספת רצף של עד 150 מטבעות': 'Plus a streak bonus of up to 150 coins',
  'משימות חדשות בעוד': 'New missions in', 'השלם את שלוש המשימות כמה ימים ברצף לבונוס שהולך וגדל': 'Finish all three missions several days in a row for a growing bonus',
  'רצף של': 'Streak:', 'משימה הושלמה': 'Mission complete', 'בונוס יומי': 'Daily bonus', 'כל המשימות הושלמו!': 'All missions done!',
  'חזור מחר להתחיל רצף': 'Come back tomorrow to start a streak', 'עלית רמה': 'Level up', 'עלית לרמה': 'You reached Lv', 'דרגה חדשה:': 'New rank:',
  // street signs
  'קפה ענן': 'CLOUD CAFE', 'פיצה 24': 'PIZZA 24', 'בורגר בר': 'BURGER BAR', 'מוזיקה חיה': 'LIVE MUSIC', 'סושי': 'SUSHI', 'מלון הים': 'SEA HOTEL',
  'גלידה': 'GELATO', 'שוק לילה': 'NIGHT MARKET', 'ברוכים הבאים': 'WELCOME', 'טיסה בטוחה': 'FLY SAFE',
  'מדפים': 'Flaps', 'מהירות עד 128 קשר': 'Speed up to 128 kt',
  // ----- 1.5.0 gameplay & feel
  "לגשת שוב ↺": "Go around ↺",
  "● הילוך חוזר": "● REPLAY",
  "📸 צלם": "📸 Photo",
  "דלג ›": "Skip ›",
  "✓ נשמר": "✓ Saved",
  "גישה לא יציבה – לגשת שוב!": "Unstable approach – go around!",
  "מגדל: גישה חוזרת מאושרת. טפס, הקף את השדה ונסה שוב.": "Tower: go-around approved. Climb, circle the field and try again.",
  "כאן הקברניט. ביצענו גישה חוזרת – זה נוהל רגיל ובטוח. אנחנו מנסים שוב.": "This is your captain. We did a go-around – a normal, safe procedure. We are trying again.",
  "קברניט: ": "Captain: ",
  "מגדל: דווח על להקת ציפורים בהמשך הנתיב. לטפס מעליה או להמשיך?": "Tower: a flock of birds is reported ahead. Climb over it or continue?",
  "לטפס מעל ": "Climb above ",
  "להמשיך": "Continue",
  "להאיץ": "Speed up",
  "מגדל: מאשר טיפוס. היה מעל ": "Tower: climb approved. Be above ",
  " מטר כשתגיע אליהן.": " m when you reach them.",
  "מגדל: הבנתי, המשך בזהירות.": "Tower: copy, continue with care.",
  "מגדל: יפה! עברת מעל הלהקה.": "Tower: nice! You passed over the flock.",
  "מגדל: חזית סערה מתקרבת לשדה. להאיץ ולהקדים אותה (דלק כפול), או להמשיך כרגיל ולנחות בתוכה?": "Tower: a storm front is moving toward the field. Speed up and beat it (double fuel burn), or continue and land in it?",
  "מגדל: מאשר האצה. שים לב לדלק.": "Tower: speed-up approved. Watch your fuel.",
  "מגדל: הסערה בדרך. רוח חזקה וגשם בגישה.": "Tower: the storm is coming. Strong wind and rain on the approach.",
  "גבירותיי ורבותיי, כאן הקברניט. אנחנו בדרך לנחיתה על נושאת מטוסים – נא להדק חגורות.": "Ladies and gentlemen, this is your captain. We are heading for a carrier landing – please fasten your seatbelts.",
  "גבירותיי ורבותיי, כאן הקברניט. אנחנו מתחילים בגישה למסלול. נא להדק חגורות ולהישאר במקומות.": "Ladies and gentlemen, this is your captain. We are starting our approach. Please fasten your seatbelts and stay seated.",
  "כאן הקברניט. יש לנו תקלה ואנחנו מטפלים בה. נא להישאר במקומות עם חגורות מהודקות.": "This is your captain. We have a problem and we are handling it. Please stay seated with your seatbelts fastened.",
  "גבירותיי ורבותיי, ברוכים הבאים. תודה על הסבלנות – ותודה על מחיאות הכפיים!": "Ladies and gentlemen, welcome. Thank you for your patience – and for the applause!",
  "גבירותיי ורבותיי, נחתנו בשלום. נא להישאר במקומות עד לעצירה מלאה.": "Ladies and gentlemen, we have landed safely. Please stay seated until we come to a full stop.",
  "המסך הקטן מימין מראה את קו הגישה: הבא את המעוין לאמצע הצלב": "The small screen on the right shows the approach path: bring the diamonds to the middle of the cross",
  "הגישה לא טובה? לחץ \"לגשת שוב\" – עדיף לנסות שוב מאשר להתרסק": "Bad approach? Press \"Go around\" – better to try again than to crash",
  "גישות חוזרות": "Go-arounds",
  "החלטות נכונות": "Good calls",
  // ----- 1.8.0
  "🗓 אתגר יומי": "🗓 Daily challenge",
  "אתגר יומי": "Daily challenge",
  "עוד לא שיחקת היום": "Not played today",
  "שיא היום: ": "Today's best: ",
  " · רצף ": " · streak ",
  " ימים": " days",
  "אתגר יומי – שיא היום": "Daily challenge – today's best",
  " ★ שיא חדש": " ★ new best",
  "ניסיונות היום": "Tries today",
  "רצף ימים": "Day streak",
  "לנסות שוב": "Try again",
  "נחיתה על המים": "Water landing",
  "נחיתה על הכביש המהיר": "Highway landing",
  "ציפורים השביתו את המנועים מעל המפרץ ואין מסלול בטווח. גלגלים למעלה, כנפיים ישרות ונגיעה רכה באזור החילוץ שבין המצופים.": "Birds killed the engines over the bay and no runway is in range. Gear up, wings level and a soft touchdown in the rescue lane between the buoys.",
  "שדה התעופה סגור. המשטרה פינתה קטע של הכביש המהיר – צר וקצר, עם עמודי תאורה משני הצדדים וגשר לפני הנגיעה.": "The airport is closed. Police cleared a stretch of motorway – narrow and short, with lamp posts on both sides and a bridge just before touchdown.",
  "נחיתה על מים – גלגלים למעלה!": "Water landing – gear UP!",
  "הגלגלים היו למטה – המטוס התהפך במים": "Gear was down – the plane flipped in the water",
  "הכנף נגעה במים והמטוס הסתחרר": "A wing dug into the water and the plane spun",
  "מהיר מדי לנחיתה על מים": "Too fast for a water landing",
  "נחתת מחוץ לאזור החילוץ": "You landed outside the rescue lane",
  "נחתת מחוץ לכביש": "You landed off the road",
  "יצאת מאזור החילוץ": "You left the rescue lane",
  "ירדת מהכביש לתעלה": "You ran off the road into the ditch",
  "נכנסת למחסום המשטרה": "You ran into the police block",
  "הכנף נגעה בכביש": "A wing hit the road",
  "מגדל: נחתת על המים! סירות החילוץ כבר בדרך אליך.": "Tower: you are down on the water! Rescue boats are on their way.",
  "מגדל: מדהים, נחתת על הכביש! המשטרה וצוותי החירום אצלך.": "Tower: amazing, you landed on the motorway! Police and rescue crews are with you.",
  "מגדל: אין מסלול בטווח. נחת על המים בין המצופים – גלגלים למעלה וכנפיים ישרות.": "Tower: no runway in range. Land on the water between the buoys – gear up and wings level.",
  "מגדל: הכביש המהיר פנוי בשבילך. הוא צר וקצר – גלגלים למטה ונגיעה מיד אחרי הגשר.": "Tower: the motorway is clear for you. It is narrow and short – gear down and touch down right after the bridge.",
  "מגדל לטיסת חירום: שדה התעופה רחוק מדי. טוס מעל העיר אל המפרץ ונחת על המים.": "Tower to emergency flight: the airport is too far. Fly over the city to the bay and land on the water.",
  "מגדל לטיסת חירום: המסלול סגור. המשטרה מפנה לך את הכביש המהיר שאחרי העיר.": "Tower to emergency flight: the runway is closed. Police are clearing the motorway beyond the city for you.",
  "גלגלים למעלה": "Gear up"
};
export const LANGS = [['he', 'עברית'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['ru', 'Русский']];
const CODES = LANGS.map(l => l[0]);

const saved = (() => { try { return localStorage.getItem('el_lang'); } catch (e) { return null; } })();
const nav = (navigator.language || 'he').toLowerCase().slice(0, 2);
export const LANG = saved && CODES.includes(saved) ? saved : nav === 'iw' ? 'he' : CODES.includes(nav) ? nav : 'en';
// the voice to ask the phone for when the tower or the captain speaks
export const VOICE = { he: 'he-IL', en: 'en-US', es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', ru: 'ru-RU' }[LANG];
export function setLang(l) { try { localStorage.setItem('el_lang', l); } catch (e) {} location.reload(); }

// every language but English is a small file of its own (lang/xx.js) holding the translations in the order of EN's keys,
// so a player only downloads the one language they use; a missing line falls back to English
let D = LANG === 'he' ? null : EN;
if (LANG !== 'he' && LANG !== 'en') { try { const arr = (await import('./lang/' + LANG + '.js')).default, ks = Object.keys(EN); D = {}; ks.forEach((k, i) => { D[k] = arr[i] ?? EN[k]; }); } catch (e) { D = EN; } }
let RX = null; const cache = new Map();
if (D) {
  const keys = Object.keys(D).sort((a, b) => b.length - a.length);
  const esc = k => k.replace(/~$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  RX = new RegExp(keys.map(k => k.endsWith('~') ? esc(k) : esc(k) + '(?![\\u0590-\\u05FF])').map(k => '(?<![\\u0590-\\u05FF])' + k).join('|'), 'g');
  for (const k of keys) if (k.endsWith('~')) D[k.slice(0, -1)] = D[k];
}
const HEB = /[֐-׿]/;
export function tr(s) {
  if (!RX || typeof s !== 'string' || !HEB.test(s)) return s;
  let r = cache.get(s); if (r !== undefined) return r;
  r = s.replace(RX, m => D[m] ?? m); if (HEB.test(r)) r = r.replace(RX, m => D[m] ?? m); r = r.replace(/־/g, '-');
  if (cache.size > 3000) cache.clear(); cache.set(s, r); return r;
}

if (RX) {
  document.documentElement.lang = LANG; document.documentElement.dir = 'ltr'; document.title = tr(document.title);
  const fix = n => {
    if (n.nodeType === 3) { const v = n.nodeValue; if (HEB.test(v)) { const t = tr(v); if (t !== v) n.nodeValue = t; } return; }
    if (n.nodeType !== 1) return;
    for (const a of ['aria-label', 'title', 'placeholder']) { const v = n.getAttribute(a); if (v && HEB.test(v)) n.setAttribute(a, tr(v)); }
    const w = document.createTreeWalker(n, 5); let x; while ((x = w.nextNode())) { if (x.nodeType === 3) fix(x); else for (const a of ['aria-label', 'title']) { const v = x.getAttribute(a); if (v && HEB.test(v)) x.setAttribute(a, tr(v)); } }
  };
  fix(document.body);
  new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'characterData') fix(m.target);
    else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v && HEB.test(v)) m.target.setAttribute(m.attributeName, tr(v)); }
    else m.addedNodes.forEach(fix);
  } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title'] });
  // canvas text (cockpit instruments, street signs)
  if (typeof CanvasRenderingContext2D !== 'undefined') {
  const P = CanvasRenderingContext2D.prototype, ft = P.fillText, st = P.strokeText;
  P.fillText = function (t, ...a) { return ft.call(this, tr(String(t)), ...a); };
  P.strokeText = function (t, ...a) { return st.call(this, tr(String(t)), ...a); };
  }
}
