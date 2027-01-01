// ===== Overclock · i18n (FR / EN) =====
// French is the source language of the UI. English is applied on top:
//   - EN: exact strings (whole text of a node, a label, a cell…)
//   - RX / FRAG: patterns for sentences built with numbers, dates or names
// The translation runs on everything rendered in the page (MutationObserver),
// and is also called explicitly by the exports (CSV, Excel, PDF).
// To add a language: copy EN, translate the values, register it in DICTS.
(() => {
  const KEY = 'overclock-lang';
  let lang = 'fr';
  try { lang = localStorage.getItem(KEY) || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'); } catch (e) { }
  if (lang !== 'fr' && lang !== 'en') lang = 'en';

  const EN = {
    // Notifications
    "L'appli n'est pas encore installée : recharge la page, puis réessaie": "The app is not installed yet: reload the page, then try again", "Notifications": "Notifications", "Activer les notifications": "Turn on notifications", "Envoyer un test": "Send a test", "✓ Actives sur cet appareil": "✓ On for this device", "Notification de test envoyée": "Test notification sent", "Notifications désactivées sur cet appareil": "Notifications off on this device", "Sur iPhone, ajoute d'abord l'appli à l'écran d'accueil (Safari → Partager → Sur l'écran d'accueil), puis ouvre-la depuis son icône.": "On iPhone, first add the app to the Home Screen (Safari → Share → Add to Home Screen), then open it from its icon.", "Ce navigateur ne permet pas les notifications.": "This browser does not support notifications.", "Pour recevoir de vraies notifications, même appli fermée, héberge ta copie sur Cloudflare et active la synchronisation (étapes 10 et 11 du guide). Sinon, utilise le fichier agenda ci-dessous.": "To get real notifications, even with the app closed, host your copy on Cloudflare and turn on sync (steps 10 and 11 of the guide). Otherwise, use the calendar file below.", "Même appli fermée, et pas de rappel si tu as déjà pointé. Le serveur ne reçoit que l'heure et le type de chaque rappel, jamais tes heures ni ton salaire.": "Even with the app closed, and no reminder if you already clocked. The server only receives the time and type of each reminder, never your hours or salary.", "Le programme d'envoi ne tourne pas encore sur ton Cloudflare : suis l'étape 11 du guide. Le test ci-dessous marche quand même.": "The sender is not running on your Cloudflare yet: follow step 11 of the guide. The test below still works.", "Ouvre l'appli au moins une fois toutes les 3 semaines : les rappels sont préparés pour cette durée. Un rappel peut arriver jusqu'à 5 minutes après l'heure.": "Open the app at least once every 3 weeks: reminders are prepared for that long. A reminder can arrive up to 5 minutes late.", "Notifications refusées : autorise-les dans les réglages du téléphone ou du navigateur": "Notifications blocked: allow them in your phone or browser settings", "Ton hébergement ne propose pas encore les notifications : mets-le à jour, puis réessaie": "Your hosting does not offer notifications yet: update it, then try again", "Il manque l'espace KV sur ton Cloudflare (étape 10 du guide)": "The KV namespace is missing on your Cloudflare (step 10 of the guide)", "La notification n'est pas partie : désactive puis réactive": "The notification was not sent: turn it off and on again",
    // Modèles d'entreprise
    'Signer la note de frais': 'Sign the expense report', 'Signe avec le doigt dans le cadre. La signature est placée dans la case de signature du salarié et n\'est pas conservée à part.': 'Sign with your finger in the frame. The signature goes in the employee signature box and is not kept separately.',
    'Fichier trop volumineux': 'File too large',
    "Modèles de mon entreprise": "My company's templates", "Sans modèle, l'appli crée des documents neutres. Si ton entreprise a ses propres formulaires, importe le fichier de modèles qu'on t'a donné : tes notes de frais et tes demandes de congé sortiront à son format.": "Without a template, the app creates neutral documents. If your company has its own forms, import the template file you were given: your expense reports and leave requests will use its format.", "Importer les modèles": "Import templates", "Remplacer les modèles": "Replace templates", "Revenir aux documents neutres": "Back to neutral documents", "Le fichier reste sur cet appareil, il n'est envoyé nulle part.": "The file stays on this device and is not sent anywhere.", "Modèles importés :": "Templates imported:", "Ce fichier de modèles n'est pas valide": "This template file is not valid", "Le PDF du modèle est illisible": "The template PDF cannot be read", "Retirer les modèles de cet appareil ? Tes données ne changent pas.": "Remove the templates from this device? Your data does not change.", "Documents neutres rétablis": "Neutral documents restored", "Fichier .ods": ".ods file", "note de frais (PDF et .ods)": "expense report (PDF and .ods)", "note de frais (PDF)": "expense report (PDF)", "demande de congé (PDF)": "leave request (PDF)",
    // Navigation
    'Accueil': 'Home', 'Saisies': 'Entries', 'Récap': 'Summary', 'Stats': 'Stats', 'Frais': 'Expenses', 'Docs': 'Docs', 'Calendrier': 'Calendar', 'Réglages': 'Settings',
    'Ajouter': 'Add', '+ Ajouter': '+ Add', 'Mois précédent': 'Previous month', 'Mois suivant': 'Next month', 'Chargement…': 'Loading…',
    'Enregistrer': 'Save', 'Annuler': 'Cancel', 'Fermer': 'Close', 'Supprimer': 'Delete', 'Modifier': 'Edit', 'Retirer': 'Remove', 'Effacer': 'Clear', 'Ouvrir': 'Open', 'Joindre': 'Attach', 'Remplacer': 'Replace', 'Télécharger': 'Download', 'Importer': 'Import', 'Import': 'Import', 'Rechercher': 'Search', 'Signer': 'Sign',
    'Enregistré sur cet appareil': 'Saved on this device', 'Synchronisé': 'Synced',
    // Types
    'Heure sup': 'Overtime', 'Heures sup': 'Overtime', 'Astreinte': 'On-call', 'Astreintes': 'On-call', 'Congé': 'Leave', 'Congés': 'Leave', 'Prime': 'Bonus', 'Primes': 'Bonuses', 'Tout': 'All', 'Tous': 'All',
    'Congé payé': 'Paid leave', 'Congé spécial': 'Special leave', 'Absence': 'Absence', 'Autre absence (non décomptée)': 'Other absence (not deducted)',
    'Congé spécial (mariage, événement familial…)': 'Special leave (wedding, family event…)', 'Congé spécial / événement familial': 'Special leave / family event', 'Absence non décomptée des congés': 'Absence not deducted from leave',
    'Prime exceptionnelle': 'One-off bonus', 'Primes exceptionnelles': 'One-off bonuses', '+ Semaine': '+ Week', 'Semaine d\'astreinte': 'On-call week',
    // Home
    'à 25 %': 'at 25%', 'à 50 %': 'at 50%', 'Prime d\'astreinte': 'On-call allowance', 'Net payé': 'Net paid', 'Net estimé': 'Estimated net', 'Notes de frais': 'Expense reports', 'Ouvrir les frais': 'Open expenses',
    'Congés payés': 'Paid leave', 'Solde total': 'Total balance', 'N-1 à poser': 'Last year to take', 'N en cours': 'This year', 'Téléphone d\'astreinte aujourd\'hui': 'On-call phone today', 'Dernières saisies': 'Latest entries',
    'Rien pour l\'instant.': 'Nothing yet.', 'C\'est toi': 'It\'s you', 'Personne': 'Nobody', 'Aucun tour prévu': 'No turn scheduled', 'demande à joindre': 'request to attach', 'demande ✓': 'request ✓',
    // List
    'Mois de paie': 'Payroll month', 'Matin': 'Morning', 'Après-midi': 'Afternoon', 'matin': 'morning', 'après-midi': 'afternoon',
    // Summary
    'Mois': 'Month', 'Global': 'Overall', 'Heures majorées': 'Overtime hours', 'Prime astreinte': 'On-call allowance', 'Détail par semaine': 'Weekly breakdown', 'Aucune heure sur ce mois de paie.': 'No hours for this payroll month.',
    'Salaire du mois': 'Salary for the month', 'Calculé vs bulletin': 'Calculated vs payslip', 'Saisir le bulletin': 'Enter payslip', 'Calculé': 'Calculated', 'Bulletin': 'Payslip', 'Écart': 'Difference',
    'Salaire de base': 'Base salary', 'Montant heures sup': 'Overtime amount', 'Autres primes': 'Other bonuses', 'Brut': 'Gross', 'Cotisations salariales': 'Employee contributions', 'Cotisations salariales (estim.)': 'Employee contributions (est.)', 'Remboursement transport': 'Transport reimbursement',
    'Net avant impôt': 'Net before tax', 'Impôt à la source': 'Income tax withheld', 'Autres retenues': 'Other deductions', 'Net': 'Net', 'Solde congés': 'Leave balance', 'Congés du mois': 'Leave this month',
    'Mail récapitulatif': 'Summary email', 'Copier le mail': 'Copy email', 'Mail copié': 'Email copied', 'Exporter ce mois': 'Export this month', 'Excel': 'Excel', 'CSV': 'CSV', 'JSON': 'JSON',
    'Excel : récap et salaire, détail des heures, congés et jours d\'astreinte, chacun sur son onglet.': 'Excel: summary and salary, hours, leave and on-call days, each on its own sheet.',
    'Le bulletin de ce mois arrive en général au début du mois suivant.': 'This month\'s payslip usually arrives early next month.',
    'Estimation (cotisations ≈ 22 % du brut, avec la réduction de cotisations sur les heures sup). Les congés et absences du mois peuvent la décaler de quelques dizaines d\'euros.': 'Estimate (contributions ≈ 22% of gross, with the overtime contribution relief). Leave and absences in the month can shift it by a few tens of euros.',
    'Heures saisies': 'Hours entered', 'Heures majorées (saisies)': 'Overtime hours (entered)', 'Date, plages, durée retenue': 'Date, time slots, counted duration', 'Heures payées (bulletins)': 'Hours paid (payslips)', 'Prime astreinte payée': 'On-call allowance paid', 'Net payé (bulletins)': 'Net paid (payslips)', 'Congés payés pris': 'Paid leave taken',
    'Chaque ligne : chiffre calculé depuis tes saisies, avec en petit le chiffre du bulletin. Les mois sans détail saisi n\'ont que le bulletin. Touche un mois pour le détail.': 'Each row: figure calculated from your entries, with the payslip figure in small print. Months without detailed entries only show the payslip. Tap a month for details.',
    'Depuis l\'embauche': 'Since hiring', 'Période': 'Period', 'Par mois': 'By month', 'Total': 'Total', 'HS 25 %': 'OT 25%', 'HS 50 %': 'OT 50%', '€ HS': 'OT €',
    // Stats
    'Gain heures sup': 'Overtime earnings', 'Net moyen': 'Average net', 'Interventions': 'Interventions', 'Congés pris': 'Leave taken', 'Heures majorées par mois': 'Overtime hours per month', 'Net payé par mois': 'Net paid per month', 'Prime d\'astreinte par mois': 'On-call allowance per month',
    'Interventions selon l\'heure de début': 'Interventions by start time', 'Nombre d\'interventions par tranche horaire.': 'Number of interventions per hour slot.', 'Interventions par client': 'Interventions per client', 'Congés par période (juin → mai)': 'Leave per period (June → May)',
    'Acquis': 'Earned', 'Pris / posés': 'Taken / booked', 'Solde': 'Balance', 'Barres claires : mois estimés, pas encore de bulletin.': 'Light bars: estimated months, no payslip yet.', 'Chaque mois utilise les chiffres du bulletin quand il est saisi, sinon le calcul de l\'appli.': 'Each month uses the payslip figures when entered, otherwise the app\'s calculation.',
    'Aucune intervention sur la période.': 'No interventions in this period.', 'Sans client': 'No client', 'Estimé': 'Estimated', 'Heures': 'Hours', 'Jours': 'Days', 'Jour': 'Day',
    // Calendar
    'Planning d\'astreinte du mois': 'On-call schedule this month', 'Toi d\'astreinte': 'You on call', 'Collègue': 'Colleague', 'CP': 'PL', 'férié': 'holiday', 'Férié': 'Public holiday',
    'Nouvelle semaine d\'astreinte': 'New on-call week', 'Modifier la semaine': 'Edit week', 'Qui a le téléphone': 'Who has the phone', 'Du': 'From', 'Au': 'To', 'Au (inclus)': 'To (inclusive)', 'Note': 'Note', 'Planning enregistré': 'Schedule saved',
    'Si deux semaines se chevauchent, le jour commun va à celle qui commence le plus tard.': 'If two weeks overlap, the shared day goes to the one that starts later.', 'Aucune semaine saisie.': 'No week entered.',
    // Forms
    'Nouvelle heure sup': 'New overtime', 'Modifier l\'heure sup': 'Edit overtime', 'Nouvelle astreinte': 'New on-call intervention', 'Modifier l\'astreinte': 'Edit on-call intervention', 'Nouveau congé': 'New leave', 'Modifier le congé': 'Edit leave',
    'Nouvelle prime exceptionnelle': 'New one-off bonus', 'Modifier la prime': 'Edit bonus', 'Date': 'Date', 'Plages horaires': 'Time slots', 'Plages': 'Time slots', '+ Ajouter une plage': '+ Add a time slot', 'Plage (début → fin)': 'Slot (start → end)',
    'Durée retenue': 'Counted duration', 'Durée': 'Duration', 'Durée (h)': 'Duration (h)', 'C\'est cette durée qui compte. Par défaut : la durée des plages.': 'This is the duration that counts. Default: the total of the time slots.', 'Description': 'Description',
    'Change-le si la ligne doit partir sur un autre récap.': 'Change it if the entry belongs to another summary.', 'Heure entamée': 'Started hour', 'Heure entamée = heure comptée': 'Started hour = counted hour', 'Heure inférieure': 'Hour below', 'Durée exacte': 'Exact duration',
    'Mon temps effectif': 'My actual time', 'Heures comptées': 'Counted hours', 'Client / site': 'Client / site', 'Client': 'Client', 'Contact': 'Contact', 'Téléphone': 'Phone', 'Ses heures': 'Their hours', 'Statut': 'Status', 'Priorité': 'Priority',
    'Terminé': 'Done', 'En cours': 'In progress', 'Planifiée': 'Scheduled', 'Basse': 'Low', 'Moyen': 'Medium', 'Haute': 'High', 'Majeur': 'Major', 'Bloquant': 'Blocking', 'Intervention, heure entamée comptée': 'Intervention, started hour counted',
    'ex. 1h, 1h30, 2': 'e.g. 1h, 1h30, 2', 'ex. 35min, 1h15': 'e.g. 35min, 1h15', 'Type': 'Type', 'Demi-journée': 'Half day', 'Journée entière': 'Full day', 'Journée, demi-journée, période': 'Full day, half day, period', 'Quelle demi-journée ?': 'Which half day?',
    'Plusieurs jours : journées entières. Pour une demi-journée, saisis-la à part.': 'Several days: full days. For a half day, enter it separately.', 'La demande regroupe les congés qui se suivent (ex. congés payés + jour de mariage).': 'The request groups consecutive leave (e.g. paid leave + wedding day).',
    'Demande d\'autorisation d\'absence': 'Absence request', 'Générer la demande (PDF)': 'Generate request (PDF)', 'Joindre la demande signée': 'Attach signed request', 'Voir la demande signée': 'View signed request', 'Pas encore de demande signée': 'No signed request yet',
    'Enregistre le congé pour générer ou joindre la demande.': 'Save the leave to generate or attach the request.', 'Générer ou joindre la demande': 'Generate or attach the request', 'Congés sans demande signée': 'Leave without a signed request',
    'Montant brut (€)': 'Gross amount (€)', 'Prime de fin d\'année, ancienneté…': 'Year-end bonus, seniority…', 'Libellé': 'Label', 'Choisis le mois du bulletin sur lequel la prime sera versée.': 'Choose the payslip month the bonus will be paid on.',
    'Prime de fin d\'année': 'Year-end bonus', 'Prime d\'ancienneté': 'Seniority bonus', 'Prime de partage de la valeur': 'Profit-sharing bonus',
    'Bulletin de paie': 'Payslip', 'HS 25 % (heures)': 'OT 25% (hours)', 'HS 50 % (heures)': 'OT 50% (hours)', 'Prime d\'astreinte (€)': 'On-call allowance (€)', 'Autres primes (€)': 'Other bonuses (€)', 'Impôt prélevé (€)': 'Tax withheld (€)', 'Autres retenues (€)': 'Other deductions (€)',
    'Net payé total (€)': 'Total net paid (€)', 'Net avant impôt (acomptes compris)': 'Net before tax (advances included)', 'Solde de congés total (N-1 + N)': 'Total leave balance (last + this year)', 'Salaire brut': 'Gross salary', 'Bulletin enregistré': 'Payslip saved',
    'Enregistrement…': 'Saving…', 'dans ton temps de travail (le reste du dépassement)': 'in your working time (the rest of the extra time)', 'Heures sup saisies : plus que le dépassement du jour. La différence est retirée de ton solde ; vérifie qu\'il n\'y a pas de doublon.': 'Overtime entered is more than the day\'s extra time. The difference is taken from your balance; check for a duplicate.',
    "Sans PDF pour l'instant": "No PDF yet", 'PDF pas encore créé': 'PDF not created yet', 'Ajouter le PDF déjà remis': 'Add the PDF already submitted', 'PDF ajouté à la note': 'PDF added to the report',
    "Reste d'heure sup": 'Rest of overtime', "dans ton temps de travail (reste d'heure sup)": 'in your working time (rest of overtime)',
    // Restes d'heures sup
    "Restes d'heures sup": 'Overtime remainders', "Les minutes au-delà de la durée retenue. Change d'avis quand tu veux.": 'The minutes beyond the duration you kept. Change your mind any time.', 'Dans ton temps de travail': 'In your working time', 'Oublié, pas compté': 'Dropped, not counted', 'À choisir, compté en attendant': 'To decide, counted meanwhile', 'Oublier': 'Drop', 'Ajouter à mon temps de travail': 'Add to my working time', 'Décider plus tard': 'Decide later', "Oublié. Tu peux changer d'avis dans Mois → Heures": 'Dropped. You can change your mind in Month → Hours', 'de reste : oublié, pas compté': 'left over: dropped, not counted', "Reste d'heure sup à classer": 'Overtime remainder to sort', 'Au solde : rattrape les jours plus courts. Oublier : pas compté, mais gardé en historique.': 'To balance: makes up for shorter days. Drop: not counted, but kept in history.',
    // Dimanches et jours fériés
    "Majoration dimanche / férié": "Sunday / holiday premium", "férié, majoré en +": "holiday, extra rate", "dimanche, majoré en +": "Sunday, extra rate", "Dimanches et fériés": "Sundays and holidays", "dimanche ou férié : majoré en plus": "Sunday or holiday: extra rate", "Dimanche et férié : majoration en plus (%)": "Sunday and holiday: extra rate (%)", "Ajoutée à celle des heures sup. 0 pour ne pas la compter.": "On top of the overtime rate. 0 to leave it out.", "Syntec, article 6.3 : 100 %, en plus des 25 ou 50 %. Vide = 100. Mets 0 pour ne pas la compter.": "Syntec, article 6.3: 100%, on top of the 25 or 50%. Empty = 100. 0 to leave it out.", "Dimanche et jour férié": "Sunday and public holiday",
    // Arrêt des comptes
    "Comptes du mois": "Month's accounts", "Ouverts": "Open", "Si la comptabilité s'arrête avant la fin du mois, indique le dernier jour compté : la suite passera sur la paie suivante.": "If payroll closes before the end of the month, set the last day counted: anything later goes to the next payroll.", "Arrêter les comptes": "Close the accounts", "Déplacer les dépenses": "Move the expenses", "Voir le mois suivant": "See next month", "Rouvrir": "Reopen", "Dernier jour compté (inclus)": "Last day counted (included)", "Décaler aussi la prime d'astreinte": "Also move the on-call bonus", "Laisse décoché si elle est payée d'avance, sur le mois entier.": "Leave unticked if it is paid in advance, on the full month.", "reste sur ce mois": "stays in this month", "Heures sup et astreintes": "Overtime and call-outs", "Dépenses en note de frais": "Expenses", "Choisis un jour de ce mois": "Pick a day in this month", "Comptes arrêtés : la suite passe sur le mois suivant": "Accounts closed: later entries go to next month", "Déplacer": "Move",
    'Heure sup enregistrée': 'Overtime saved', 'Astreinte enregistrée': 'On-call intervention saved', 'Congé enregistré': 'Leave saved', 'Prime enregistrée': 'Bonus saved', 'Réglage enregistré': 'Setting saved',
    'Indique une plage ou une durée': 'Enter a time slot or a duration', 'Indique ton temps effectif': 'Enter your actual time', 'La date de fin est avant le début': 'The end date is before the start', 'Indique le montant et le mois de paie': 'Enter the amount and the payroll month',
    'Supprimer cette ligne ?': 'Delete this entry?',
    // Expenses
    'Nouvelle dépense': 'New expense', '+ Nouvelle dépense': '+ New expense', 'Modifier la dépense': 'Edit expense', 'Dépenses': 'Expenses', 'Aucune dépense': 'No expenses', 'Aucune dépense.': 'No expenses.', 'Aucune note de frais.': 'No expense reports.',
    'Brouillon': 'Draft', 'Remise': 'Handed in', '‹ Toutes les notes': '‹ All reports', 'Catégorie': 'Category', 'Nature': 'Description', 'Nature de la dépense': 'Expense description', 'Montant TTC (€)': 'Amount incl. VAT (€)', 'Montant TTC': 'Amount', 'Montant (€)': 'Amount (€)',
    'Repas clientèle – prospection': 'Client meals – business development', 'Frais de mission (repas interne, déplacement)': 'Business travel (internal meals, trips)', 'Autres frais professionnels': 'Other business expenses', 'Repas client': 'Client meal', 'Mission': 'Travel', 'Autres frais': 'Other', 'Autres': 'Other', 'Autre': 'Other',
    'Facture': 'Receipt', 'Factures': 'Receipts', 'Ajouter la facture': 'Add the receipt', 'Ajouter avec la facture': 'Add with the receipt', 'Aucune facture jointe': 'No receipt attached', 'Joindre un fichier (PDF, photo)': 'Attach a file (PDF, photo)', '… ou choisir une facture déjà enregistrée': '… or pick a receipt already saved',
    'J\'ai la facture en papier (je l\'agrafe à la note)': 'I have a paper receipt (stapled to the report)', 'Voir la facture': 'View receipt', 'facture manquante': 'missing receipt', '✓ facture papier': '✓ paper receipt', 'Toutes les factures sont là.': 'All receipts are there.',
    'Total à rembourser': 'Total to reimburse', 'Imprimer et remettre': 'Print and hand in', 'PDF à imprimer': 'PDF to print', 'Fichier Excel': 'Excel file', 'Copie archivée': 'Archived copy', 'Marquer remise': 'Mark as handed in', 'Supprimer la note': 'Delete report',
    'Le PDF contient la note de frais suivie des factures. Une copie est gardée dans Docs.': 'The PDF contains the expense report followed by the receipts. A copy is kept in Docs.', 'Note marquée comme remise': 'Report marked as handed in',
    'Supprimer cette note de frais ? Les factures restent dans Docs.': 'Delete this expense report? Receipts stay in Docs.', 'Abonnement': 'Subscription', 'Me le rappeler chaque mois': 'Remind me every month', 'Jour du mois': 'Day of month',
    'Dépense enregistrée': 'Expense saved', 'Dépense enregistrée, facture à ajouter': 'Expense saved, receipt to add', 'Date, nature et montant sont obligatoires': 'Date, description and amount are required', 'Facture ajoutée': 'Receipt added', 'Envoi de la facture…': 'Uploading receipt…',
    'Préparation du PDF…': 'Preparing PDF…', 'Préparation du fichier Excel…': 'Preparing Excel file…', 'Impossible de charger le module Excel, essaie le CSV': 'Could not load the Excel module, try CSV', 'Abonnement logiciel': 'Software subscription',
    'Repas suite à un déplacement chez ': 'Meal during a trip to ', 'Titre de transport – déplacement chez ': 'Transport ticket – trip to ', 'Taxi – déplacement chez ': 'Taxi – trip to ',
    // Docs
    'Document': 'Document', 'Image': 'Image', 'PDF': 'PDF', 'Titre': 'Title', 'Demande de congé': 'Leave request', 'Demande d\'absence': 'Absence request', 'Note de frais': 'Expense report', 'facture, congé…': 'receipt, leave…',
    'Document ajouté': 'Document added', 'Document mis à jour': 'Document updated', 'Document supprimé': 'Document deleted', 'Document introuvable': 'Document not found', 'Fichier introuvable sur cet appareil': 'File not found on this device',
    'Fichier trop lourd (20 Mo max)': 'File too large (20 MB max)', 'Format non pris en charge : PDF, JPG ou PNG': 'Unsupported format: PDF, JPG or PNG', 'Envoi du fichier…': 'Uploading file…', 'Envoi de fichiers indisponible ici': 'File upload unavailable here',
    'Patiente, le document se charge': 'Hold on, the document is loading', 'Utilise « Télécharger ».': 'Use “Download”.', 'Module introuvable (connexion ?)': 'Module not found (connection?)',
    // Signature
    'Signer la demande': 'Sign the request', 'Générer sans signature': 'Generate without signature', 'Signe avec le doigt dans le cadre. La signature est placée dans la case « Signature du demandeur » et n\'est pas conservée.': 'Sign with your finger in the box. The signature is placed in the “Applicant signature” box and is not kept.',
    'Signe dans le cadre, ou choisis « sans signature »': 'Sign in the box, or choose “without signature”', 'Préparation de la demande…': 'Preparing the request…', 'Demande signée enregistrée': 'Signed request saved',
    // Settings
    'Identité et notes de frais': 'Identity and expense reports', 'Nom': 'Last name', 'Prénom': 'First name', 'Entreprise': 'Company', 'Notes de frais remises à': 'Expense reports handed to', 'Ton nom dans le planning': 'Your name in the schedule', 'Signature du mail': 'Email signature',
    'Salaire brut annuel': 'Annual gross salary', 'Chaque salaire s\'applique à partir de sa date. Taux horaire = brut ÷ 12 ÷ 151.67 h.': 'Each salary applies from its date. Hourly rate = gross ÷ 12 ÷ 151.67 h.', 'Il faut garder au moins un salaire': 'Keep at least one salary',
    'Prime par jour (€ brut)': 'Allowance per day (gross €)', 'Coefficient week-end et férié': 'Weekend and holiday multiplier', 'Coefficient': 'Multiplier', 'Jours acquis par mois': 'Days earned per month', 'Vendredi entier compte': 'Full Friday counts', 'Demi-vendredi compte': 'Half Friday counts',
    'Date d\'entrée': 'Start date', 'Ajustement de solde (j)': 'Balance adjustment (d)', 'À utiliser seulement si ton solde diffère du bulletin': 'Only use if your balance differs from the payslip', 'Heures à 25 % par semaine avant 50 %': 'Hours at 25% per week before 50%', 'De la 36e à la 43e heure : 8 h': 'From the 36th to the 43rd hour: 8 h', 'Heures mensuelles': 'Monthly hours',
    'Estimation du net': 'Net estimate', 'Cotisations salariales (% du brut)': 'Employee contributions (% of gross)', 'Environ 22 % : ajuste avec tes bulletins': 'About 22%: adjust with your payslips', 'Réduction de cotisations sur les HS (%)': 'Overtime contribution relief (%)', 'Remboursement transport (€ / mois)': 'Transport reimbursement (€ / month)',
    'Taux de prélèvement à la source (%)': 'Income tax withholding rate (%)', 'Ton taux personnalisé, visible sur le bulletin': 'Your personal rate, shown on the payslip', 'Bulletins de paie': 'Payslips', '+ Ajouter un bulletin': '+ Add a payslip',
    'Données de démonstration': 'Demo data', 'Ces données sont fictives et servent à découvrir l\'appli. Quand tu es prêt, efface-les et saisis les tiennes.': 'This data is fictitious and is here to explore the app. When you are ready, clear it and enter your own.', 'Effacer et commencer': 'Clear and start',
    'Charger la démo': 'Load demo', 'Charger les données de démo': 'Load demo data', 'Données de démonstration chargées': 'Demo data loaded', 'Remplacer tes données actuelles par les données de démonstration ?': 'Replace your current data with the demo data?',
    'Données': 'Data', 'Sauvegarde': 'Backup', 'Exporter (JSON)': 'Export (JSON)', 'Exporter (CSV)': 'Export (CSV)', 'Importer (JSON)': 'Import (JSON)', 'Tout effacer': 'Erase everything', 'Import terminé': 'Import complete', 'Fichier JSON illisible': 'Unreadable JSON file',
    'L\'import remplace les lignes ayant le même identifiant et ajoute les autres.': 'Import replaces entries with the same ID and adds the others.', 'Tout est stocké uniquement dans ce navigateur, sur cet appareil. Exporte régulièrement pour garder une sauvegarde.': 'Everything is stored only in this browser, on this device. Export regularly to keep a backup.',
    'Effacer toutes les données et fichiers de cette appli sur cet appareil ? Pense à exporter avant si besoin.': 'Erase all data and files of this app on this device? Export first if needed.', 'Tout est effacé : commence par tes réglages': 'Everything is erased: start with your settings',
    'Stockage du navigateur plein : exporte et nettoie tes données': 'Browser storage full: export and clean up your data', 'Texte sélectionné : copie-le avec le menu': 'Text selected: copy it from the menu',
    'Langue': 'Language', 'Langue / Language': 'Language / Langue',
    // PDF & exports
    'NOTE DE FRAIS': 'EXPENSE REPORT', 'DEMANDE D\'ABSENCE': 'ABSENCE REQUEST', 'Date de la note': 'Report date', 'TOTAL À REMBOURSER': 'TOTAL TO REIMBURSE', 'Signature du salarié': 'Employee signature', 'Visa du responsable': 'Manager approval',
    'Les justificatifs sont joints en annexe de ce document.': 'Receipts are attached to this document.', 'Je souhaite prendre :': 'I would like to take:', 'du': 'from', 'au': 'to', 'Date de la demande': 'Request date', 'Signature du demandeur': 'Applicant signature',
    'Réponse du responsable': 'Manager\'s response', 'Accordé': 'Approved', 'Refusé': 'Declined', 'Date :': 'Date:', 'Nom et signature :': 'Name and signature:', 'Motif du refus :': 'Reason for refusal:',
    'Heures à 25 %': 'Hours at 25%', 'Heures à 50 %': 'Hours at 50%', 'Taux horaire': 'Hourly rate', 'Jours d\'astreinte': 'On-call days', 'Congés payés décomptés (j)': 'Paid leave deducted (d)', 'Jours décomptés': 'Days deducted', 'Prime (€)': 'Allowance (€)', 'dont 25 %': 'of which 25%', 'dont 50 %': 'of which 50%',
    'Montant HS (€)': 'Overtime amount (€)', 'Prime astreinte (€)': 'On-call allowance (€)', 'Brut estimé (€)': 'Estimated gross (€)', 'Net estimé (€)': 'Estimated net (€)', 'Heures': 'Hours',
    'Fichier proposé au téléchargement': 'File offered for download', 'Événement familial': 'Family event', 'brut': 'gross',
    'Importer le PDF': 'Import PDF', 'Importe le PDF : le mois et les montants se remplissent tout seuls': 'Import the PDF: the month and amounts fill in automatically', 'Lecture du bulletin…': 'Reading the payslip…',
    'Mois introuvable : choisis d\'abord le mois du bulletin': 'Month not found: choose the payslip month first', 'PDF enregistré, mais montants illisibles : remplis-les à la main': 'PDF saved, but amounts unreadable: fill them in by hand', 'Fichier enregistré : remplis les montants à la main': 'File saved: fill in the amounts by hand',
    // Pointage et rappels
    'Arrivée': 'Clock in', 'Pause WC': 'Restroom break', 'Reprise': 'Back', 'Départ': 'Clock out', 'WC': 'Restroom', 'Je reprends': 'Resume work', 'Pas encore pointé aujourd\'hui': 'Not clocked in yet today',
    'Pointage · aujourd\'hui': 'Time clock · today', 'Historique': 'History', 'Travaillé': 'Worked', 'Pauses': 'Breaks', 'Créer l\'heure sup': 'Create overtime', 'Ignorer': 'Ignore',
    '+ Ajouter un pointage': '+ Add a clock event', 'Pointages': 'Clock events', 'Pointage enregistré': 'Clock events saved', 'Historique du pointage': 'Time clock history', 'Aucun pointage pour l\'instant.': 'No clock events yet.',
    'Tu n\'as pas encore pointé ton arrivée.': 'You haven\'t clocked in yet.', 'Pense à pointer ton départ.': 'Remember to clock out.', 'Toujours en pause ? Pense à pointer ta reprise.': 'Still on break? Remember to clock back in.',
    '📞 C\'est toi qui as le téléphone d\'astreinte aujourd\'hui.': '📞 You have the on-call phone today.', 'Fin du mois : des notes de frais ou des congés à saisir ?': 'End of month: any expenses or leave to enter?',
    'Des heures sup ou une intervention d\'astreinte aujourd\'hui ?': 'Any overtime or on-call intervention today?', '+ Heure sup': '+ Overtime', '+ Intervention': '+ Intervention', 'Masquer': 'Hide', 'Frais': 'Expenses',
    'Pointage et rappels': 'Time clock and reminders', 'Pointage': 'Time clock', 'Arrivée, pause, reprise et départ': 'Clock in, break, back and clock out', 'Astreinte du jour': 'On-call today', 'Quand c\'est toi qui as le téléphone': 'When you have the phone',
    'Astreinte le week-end aussi': 'On-call on weekends too', 'Heures sup et interventions': 'Overtime and interventions', 'Chaque soir, si rien n\'est saisi': 'Every evening, if nothing is entered', 'Bulletin de paie': 'Payslip',
    'Fin du mois': 'End of month', 'Notes de frais et congés, 5 jours avant la fin du mois': 'Expenses and leave, 5 days before month end', 'Rappel du soir': 'Evening reminder', 'Journée de travail (h)': 'Working day (h)',
    'Bulletin : jour ouvré du mois': 'Payslip: working day of the month', 'Télécharger mes rappels (agenda .ics)': 'Download my reminders (calendar .ics)', 'Tous les rappels sont désactivés': 'All reminders are turned off',
    'Ouvre le fichier sur ton téléphone et ajoute-le à un calendrier dédié « Overclock » : les rappels sonnent même appli fermée. Après un changement de réglage, supprime ce calendrier et réimporte le fichier. Dans l\'appli, les rappels s\'affichent aussi en haut de l\'accueil.': 'Open the file on your phone and add it to a dedicated “Overclock” calendar: reminders ring even when the app is closed. After changing a setting, delete that calendar and import the file again. In the app, reminders also show at the top of Home.',
    'Coller des interventions': 'Paste interventions', 'Coller des interventions depuis un tableur': 'Paste interventions from a spreadsheet', 'Coller des interventions d\'astreinte': 'Paste on-call interventions', 'Aucune ligne reconnue': 'No line recognised',
    'Copie les lignes depuis ton tableur (Excel, Sheets…) et colle-les ici, avec ou sans la ligne de titres. Colonnes reconnues : date, heure de début, heure de fin, temps réel, heures comptées, client, contact, téléphone, collègue, description, statut, priorité. Sans titres : la date, les deux heures et la durée sont détectées toutes seules.': 'Copy the rows from your spreadsheet (Excel, Sheets…) and paste them here, with or without the header row. Recognised columns: date, start time, end time, actual time, counted hours, client, contact, phone, colleague, description, status, priority. Without headers, the date, both times and the duration are detected automatically.',
    'Prime de vacances (€)': 'Holiday bonus (€)', 'Remboursement transport (€)': 'Transport reimbursement (€)', 'Mutuelle, part salariale (€)': 'Health insurance, employee share (€)', 'Dépassement de la journée (pointage)': 'Beyond the working day (time clock)',
    '⏱ Pointer ton arrivée': '⏱ Clock in', '⏱ Pointer ta pause': '⏱ Start your break', '⏱ Pointer ta reprise': '⏱ Clock back in', '⏱ Pointer ton départ': '⏱ Clock out', 'Importer ton bulletin de paie dans Overclock': 'Import your payslip into Overclock',
    'Fin du mois : notes de frais et congés à saisir ?': 'End of month: expenses and leave to enter?', '📞 Astreinte : c\'est toi aujourd\'hui': '📞 On-call: it\'s you today', 'Heures sup ou intervention d\'astreinte aujourd\'hui ?': 'Overtime or on-call intervention today?',
    // Tutoriel et assistant
    '👋 Bienvenue dans Overclock': '👋 Welcome to Overclock', '⏱ Pointage': '⏱ Time clock', '➕ Heures sup et astreintes': '➕ Overtime and on-call', '📄 Bulletins de paie': '📄 Payslips', '🏖 Congés, frais et documents': '🏖 Leave, expenses and documents', '🔔 Rappels': '🔔 Reminders', '🚀 À toi de jouer': '🚀 Your turn',
    'Overclock suit tes heures sup, tes astreintes, tes congés, ton pointage et tes notes de frais. Les données affichées sont fictives : explore librement. Tout reste dans ce navigateur, sur cet appareil.': 'Overclock tracks your overtime, on-call duty, leave, time clock and expense reports. The data shown is fictitious: explore freely. Everything stays in this browser, on this device.',
    'Sur l\'accueil, pointe ton arrivée, tes pauses (WC compris), ta reprise et ton départ en un geste. Si ta journée dépasse sa durée normale, l\'appli te propose de créer l\'heure sup déjà remplie.': 'On Home, clock in, take breaks (restroom included), clock back in and clock out with one tap. If your day runs longer than normal, the app offers to create the overtime entry for you.',
    'Le bouton + ajoute une heure sup, une intervention d\'astreinte, un congé ou une prime. Les majorations sont calculées par semaine : 25 % pour les 8 premières heures au-delà de 35 h, 50 % ensuite. Tes anciennes interventions se collent depuis un tableur (Saisies → Astreintes).': 'The + button adds overtime, an on-call intervention, leave or a bonus. Premiums are computed per week: 25% for the first 8 hours beyond 35 h, 50% after that. Past interventions can be pasted from a spreadsheet (Entries → On-call).',
    'Importe tes bulletins en PDF : l\'appli essaie de lire le mois et les montants (brut, heures sup, primes, net, impôt…). Si ton bulletin n\'est pas reconnu, saisis les chiffres à la main. Le récap compare ensuite le calculé et le payé.': 'Import your payslips as PDFs: the app tries to read the month and the amounts (gross, overtime, bonuses, net, tax…). If your payslip is not recognised, enter the figures by hand. The summary then compares calculated and paid.',
    'Les congés sont décomptés en jours ouvrables (vendredi = 2 jours, réglable). Les notes de frais se préparent mois par mois avec leurs factures, puis s\'impriment en PDF. Tout est rangé dans Docs.': 'Leave is counted in working days (Friday = 2 days, configurable). Expense reports are prepared month by month with their receipts, then printed as a PDF. Everything is filed in Docs.',
    'Les rappels (pointage, astreinte du jour, bulletin, fin de mois, heures sup du soir) s\'affichent en haut de l\'accueil. Pour les recevoir sur ton téléphone même appli fermée, télécharge le fichier agenda dans Réglages → Pointage et rappels. Chaque rappel se désactive séparément.': 'Reminders (time clock, on-call today, payslip, end of month, evening overtime) show at the top of Home. To get them on your phone even with the app closed, download the calendar file in Settings → Time clock and reminders. Each reminder can be turned off separately.',
    'Quand tu as fait le tour, efface la démo : importe ton dernier bulletin de salaire et l\'appli se configure presque toute seule (nom, entreprise, convention, salaire, mutuelle…). Un assistant t\'aide ensuite à vérifier et compléter. Tu peux revoir ce tutoriel dans Réglages → Aide.': 'When you have looked around, clear the demo: import your latest payslip and the app sets itself up almost on its own (name, company, agreement, salary, health insurance…). An assistant then helps you check and complete it. You can see this tutorial again in Settings → Help.',
    '‹ Précédent': '‹ Previous', 'Suivant ›': 'Next ›', 'Suivant': 'Next', 'Terminer': 'Finish', '‹ Retour': '‹ Back', 'Effacer la démo et commencer': 'Erase the demo and start', 'Ne plus afficher au démarrage': 'Don\'t show at startup',
    'Aide': 'Help', 'Revoir le tutoriel': 'See the tutorial again', 'Assistant de démarrage': 'Setup assistant', 'Reprendre l\'assistant de démarrage': 'Resume the setup assistant', 'C\'est prêt ! Bon suivi.': 'All set! Happy tracking.',
    'Toi et ton contrat': 'You and your contract', 'Rémunération': 'Pay', 'Primes de l\'année': 'Yearly bonuses', 'Interventions d\'astreinte': 'On-call interventions', 'Convention collective': 'Collective agreement', 'Syntec (bureaux d\'études, numérique, conseil)': 'Syntec (engineering, IT, consulting)',
    'Salaire brut annuel (€)': 'Annual gross salary (€)', 'Celui de ton contrat ou de ta dernière augmentation. L\'historique se gère dans Réglages.': 'From your contract or your last raise. History is managed in Settings.', 'Depuis le': 'Since',
    'Mutuelle, part salariale (€ / mois)': 'Health insurance, employee share (€ / month)', 'Mutuelle (part salariale)': 'Health insurance (employee share)',
    'Navigo : l\'employeur rembourse au moins 50 % de l\'abonnement. Mutuelle : regarde la ligne « Complémentaire santé » de ton bulletin, colonne salarié.': 'Public transport: the employer reimburses at least 50% of the pass. Health insurance: look for the “Complémentaire santé” line on your payslip, employee column.',
    'Prime de vacances (€ brut)': 'Holiday bonus (gross €)', 'Versée en': 'Paid in', '13e mois / prime de fin d\'année (€ brut)': '13th month / year-end bonus (gross €)', 'Prime de vacances': 'Holiday bonus',
    'Laisse vide si tu n\'en as pas. Elles seront ajoutées comme primes sur le prochain mois de paie concerné ; tu pourras les modifier dans Saisies → Primes.': 'Leave empty if you have none. They will be added as bonuses on the next matching payroll month; you can edit them in Entries → Bonuses.',
    'Selon ta convention ou ton entreprise, tu peux avoir une prime de vacances, un 13e mois ou une prime de fin d\'année.': 'Depending on your agreement or company, you may get a holiday bonus, a 13th month or a year-end bonus.',
    'Tes semaines d\'astreinte se saisissent ensuite dans Calendrier → « + Semaine ». Laisse la prime à 0 si tu n\'as pas d\'astreinte.': 'Enter your on-call weeks afterwards in Calendar → “+ Week”. Leave the allowance at 0 if you have no on-call duty.',
    'Importer un bulletin PDF': 'Import a payslip PDF', 'Saisir à la main': 'Enter by hand', 'Coller mes interventions': 'Paste my interventions', 'Ensuite, pense à télécharger tes rappels dans Réglages → Pointage et rappels.': 'Then remember to download your reminders in Settings → Time clock and reminders.',
    'Importe tes derniers bulletins en PDF, un par un : l\'appli lit le mois et les montants quand le format est reconnu, et garde le fichier dans Docs. Sinon, saisis les chiffres importants à la main : brut, heures sup, prime d\'astreinte, autres primes, transport, net payé, impôt prélevé, solde de congés.': 'Import your latest payslips as PDFs, one by one: the app reads the month and amounts when the format is recognised, and keeps the file in Docs. Otherwise, enter the key figures by hand: gross, overtime, on-call allowance, other bonuses, transport, net paid, tax withheld, leave balance.',
    'Si tu suis déjà tes interventions d\'astreinte dans un tableur, copie les lignes (date, heure de début, heure de fin, temps réel, heures comptées, client, description…) et colle-les : l\'appli les reconnaît, avec ou sans ligne de titres. L\'heure réellement comptée est celle qui sert au calcul.': 'If you already track your on-call interventions in a spreadsheet, copy the rows (date, start time, end time, actual time, counted hours, client, description…) and paste them: the app recognises them, with or without a header row. The counted hours are what the calculation uses.',
    'Convention Syntec : une': 'Syntec agreement: a', 'prime de vacances': 'holiday bonus', 'est obligatoire. Elle vaut au moins 10 % de la masse globale des indemnités de congés payés de l\'entreprise ; elle est souvent versée en mai ou juin, parfois intégrée à une autre prime. Vérifie sur tes bulletins ou demande aux RH.': 'is mandatory. It is at least 10% of the company\'s total paid-leave pay; it is often paid in May or June, sometimes merged into another bonus. Check your payslips or ask HR.',
    // Solde d'heures
    'Temps de travail': 'Working time', 'Ignoré': 'Ignored', 'Que faire de ce temps ?': 'What should this time count as?', 'Attendu': 'Expected', 'Solde': 'Balance', 'Solde du mois': 'Month balance', 'Solde d\'heures global': 'Overall hours balance',
    'Heure sup : payée, elle ne rattrape pas un retard. Temps de travail : compte dans ton solde et rattrape les jours plus courts. Ignorer : pas compté.': 'Overtime: paid, it doesn\'t make up for a shortfall. Working time: counts in your balance and makes up for shorter days. Ignore: not counted.',
    'Ajouté à ton temps de travail': 'Added to your working time', 'Dépassement ignoré': 'Extra time ignored', 'Détail': 'Details', 'Tu es à l\'équilibre.': 'You are even.', 'non pointé': 'not clocked', 'en cours': 'in progress', 'à choisir': 'to decide',
    'Modifier le pointage': 'Edit clock events', 'Choix :': 'Choice:', 'Aucun pointage ce jour-là.': 'No clock events that day.',
    'Seuls les jours pointés et terminés comptent. Attendu :': 'Only clocked and finished days count. Expected:',
    // Autorisation des heures sup
    'Ton employeur a-t-il demandé ou autorisé cette heure sup avant que tu la fasses ?': 'Did your employer request or authorise this overtime before you did it?', 'Oui, elle est autorisée': 'Yes, it is authorised', 'Non': 'No', 'La noter quand même': 'Record it anyway', 'Mettre en temps de travail': 'Count it as working time',
    'Sans accord de ton employeur, cette heure sup risque de ne pas être payée : elle passe pour du temps fait de ton plein gré. Tu peux la noter pour ton suivi, mais ce n\'est pas conseillé : fais-la d\'abord valider.': 'Without your employer\'s approval, this overtime may not be paid: it counts as time worked of your own accord. You can record it for your own tracking, but it is not advisable: get it approved first.',
    'Sans accord de ton employeur, cette heure sup risque de ne pas être payée : elle passe pour du temps fait de ton plein gré. La noter quand même ?': 'Without your employer\'s approval, this overtime may not be paid: it counts as time worked of your own accord. Record it anyway?',
    'Autorisée par ton employeur ?': 'Authorised by your employer?', 'À confirmer': 'To be confirmed', 'Oui, demandée ou autorisée': 'Yes, requested or authorised', 'non autorisée': 'not authorised', 'à valider': 'to approve',
    'Une heure sup n\'est due que si ton employeur l\'a demandée ou autorisée avant, même implicitement (ou si la charge de travail confiée l\'imposait). Sans accord, c\'est du temps fait de ton plein gré : mieux vaut ne pas la compter.': 'Overtime is only owed if your employer requested or authorised it beforehand, even implicitly (or if the workload you were given required it). Without approval, it is time worked of your own accord: better not to count it.',
    // Synchronisation
    'Synchronisation entre appareils': 'Sync across devices', 'Adresse de synchro': 'Sync address', 'Clé de synchronisation': 'Sync key', 'Activer la synchronisation': 'Turn on sync', 'Synchroniser maintenant': 'Sync now', 'Désactiver': 'Turn off',
    'Cloudflare Pages : api/sync · hébergement PHP : api/sync.php': 'Cloudflare Pages: api/sync · PHP hosting: api/sync.php', 'Synchronisé': 'Synced', 'Synchronisation…': 'Syncing…', 'Synchro en attente': 'Sync pending', 'Déjà à jour': 'Already up to date',
    'Données récupérées du serveur': 'Data retrieved from the server', 'Synchronisation activée': 'Sync turned on', 'Synchronisation désactivée sur cet appareil': 'Sync turned off on this device', 'Clé de synchronisation refusée par le serveur': 'Sync key rejected by the server',
    'Clé de chiffrement différente de celle des données du serveur': 'Encryption key differs from the one used for the server data', 'Indique l\'adresse et une clé d\'au moins 12 caractères': 'Enter the address and a key of at least 12 characters',
    'Tes données ont changé sur cet appareil et sur un autre. Quelle version garder ?': 'Your data changed on this device and on another one. Which version should be kept?', 'Celle du serveur (autre appareil)': 'The server\'s (other device)', 'Celle de cet appareil': 'This device\'s', 'Décider plus tard': 'Decide later',
    'Le serveur contient déjà des données. Que faire ?': 'The server already holds data. What should happen?', 'Récupérer les données du serveur': 'Retrieve the server data', 'Les remplacer par celles de cet appareil': 'Replace them with this device\'s data',
    'Désactiver la synchronisation sur cet appareil ? Les données restent ici et sur le serveur.': 'Turn off sync on this device? Data stays here and on the server.',
    'Par défaut, tes données restent sur cet appareil. Si tu héberges Overclock avec son module de synchro (Cloudflare Pages, hébergement PHP, VPS…), tu peux les retrouver sur tous tes appareils. Elles sont chiffrées avant l\'envoi : le serveur ne peut pas les lire.': 'By default, your data stays on this device. If you host Overclock with its sync module (Cloudflare Pages, PHP hosting, VPS…), you can find it on all your devices. It is encrypted before sending: the server cannot read it.',
    'La même que sur le serveur, et sur tous tes appareils. Elle sert aussi à chiffrer : garde-la, sans elle les données du serveur sont illisibles.': 'The same as on the server, and on all your devices. It is also used for encryption: keep it, without it the server data cannot be read.',
    'Les fichiers joints (bulletins PDF, factures, photos) restent sur l\'appareil où tu les as ajoutés.': 'Attached files (payslip PDFs, receipts, photos) stay on the device where you added them.',
    // Conventions
    'Convention collective': 'Collective agreement', 'Convention': 'Agreement', 'Statut': 'Status', 'ETAM (contingent 130 h)': 'ETAM (130 h quota)', 'Ingénieur ou cadre (contingent 220 h)': 'Engineer or manager (220 h quota)', 'Date de naissance': 'Date of birth',
    'Facultatif : certains congés d\'ancienneté dépendent de l\'âge.': 'Optional: some seniority leave depends on age.', 'Heures sup': 'Overtime', 'Contingent annuel': 'Annual overtime quota', 'Congés d\'ancienneté': 'Seniority leave', 'aucun': 'none', 'Prime de vacances': 'Holiday bonus',
    'obligatoire, au moins 10 % de la masse des indemnités de congés payés': 'mandatory, at least 10% of the total paid-leave pay', 'Accord d\'entreprise : modifier les règles': 'Company agreement: change the rules',
    'Un accord d\'entreprise peut fixer d\'autres taux (jamais moins de 10 %) ou un autre contingent. Laisse vide pour garder la règle de la convention.': 'A company agreement can set other rates (never below 10%) or another quota. Leave empty to keep the agreement\'s rule.',
    'Majoration 1 (%)': 'Premium 1 (%)', 'Heures au 1er taux / semaine': 'Hours at the 1st rate / week', 'Majoration 2 (%)': 'Premium 2 (%)', 'Contingent annuel (h)': 'Annual quota (h)', 'Récap et mail': 'Summary and email', 'Valeur invalide': 'Invalid value',
    'Règles simplifiées, à vérifier avec ta convention, ton accord d\'entreprise et ton bulletin. Sources : Code du travail, Légifrance, code.travail.gouv.fr.': 'Simplified rules: check them against your agreement, your company agreement and your payslip. Sources: French Labour Code, Légifrance, code.travail.gouv.fr.',
    'Le taux ne peut pas être inférieur à 10 % : 10 % sera appliqué': 'The rate cannot be below 10%: 10% will be applied', 'Au-delà, chaque heure sup ouvre droit à une contrepartie obligatoire en repos.': 'Beyond it, each overtime hour gives a mandatory compensatory rest.',
    'Syntec (IDCC 1486)': 'Syntec (IDCC 1486)', 'Code du travail (sans convention)': 'Labour Code (no agreement)', 'Métallurgie (IDCC 3248)': 'Metalworking (IDCC 3248)', 'Autre convention ou accord d\'entreprise': 'Other agreement or company agreement',
    'ETAM (employé, technicien, agent de maîtrise)': 'ETAM (employee, technician, supervisor)', 'Ingénieur ou cadre': 'Engineer or manager',
    'Elle fixe les majorations, le contingent d\'heures sup et les congés d\'ancienneté. Tu la trouves sur ton bulletin de paie (ligne « Convention collective » ou IDCC).': 'It sets overtime premiums, the overtime quota and seniority leave. You will find it on your payslip (“Convention collective” line or IDCC).',
    'Jours en plus': 'Longer days', 'Jours en moins': 'Shorter days', 'Dont à traiter': 'Of which to decide',
    'Solde = jours en plus − jours en moins. Dès 1 min de dépassement, l\'appli te demande quoi en faire ; tant que tu n\'as pas choisi, il est compté dans le solde. Les retards comptent directement.': 'Balance = longer days − shorter days. From 1 min over, the app asks what to do with it; until you choose, it is counted in the balance. Shortfalls count directly.',
    'Adresse refusée : utilise https:// (ou un chemin comme api/sync)': 'Address refused: use https:// (or a path like api/sync)', 'Fichier trop volumineux (50 Mo maximum)': 'File too large (50 MB maximum)', 'Module introuvable': 'Module not found',
    'Clé secrète': 'Secret key', 'Générer une clé': 'Generate a key', 'Afficher': 'Show', 'Identifiant serveur': 'Server ID', 'calculé à partir de la clé': 'computed from the key',
    'Au moins 16 caractères. La même sur tous tes appareils. Elle chiffre tes données : ne la donne à personne, et garde-la (sans elle, les données du serveur sont illisibles).': 'At least 16 characters. The same on all your devices. It encrypts your data: never share it, and keep it safe (without it, the data on the server cannot be read).',
    'C\'est lui, et seulement lui, qu\'on ajoute dans la configuration du serveur (SYNC_TOKENS ou config.php). Il ne permet pas de déchiffrer tes données.': 'This, and only this, is what goes into the server configuration (SYNC_TOKENS or config.php). It cannot decrypt your data.',
    'Clé refusée : l\'identifiant serveur n\'est pas enregistré sur le serveur': 'Key refused: the server ID is not registered on the server', 'Trop de tentatives : réessaie dans 15 minutes': 'Too many attempts: try again in 15 minutes',
    'Indique l\'adresse et une clé de 16 à 200 caractères': 'Enter the address and a key of 16 to 200 characters', 'Format de données inconnu': 'Unknown data format',
    'Appli verrouillée': 'App locked',
    'Déverrouiller': 'Unlock',
    'Déverrouiller Overclock': 'Unlock Overclock',
    'Empreinte, visage ou code du téléphone': 'Fingerprint, face or phone PIN',
    'Déverrouillage annulé. Appuie sur « Déverrouiller » pour réessayer.': 'Unlock cancelled. Tap “Unlock” to try again.',
    'Aucun verrouillage d\'écran sur ce téléphone : active-en un pour protéger tes données': 'No screen lock on this phone: turn one on to protect your data',
    'Verrouillage': 'Lock',
    'Verrouiller l\'appli': 'Lock the app',
    'Empreinte, visage ou code du téléphone, à l\'ouverture et après 5 min en arrière-plan': 'Fingerprint, face or phone PIN, on opening and after 5 min in the background',
    'Tes données sont aussi chiffrées dans le téléphone, avec une clé gardée par la puce de sécurité (Android Keystore).': 'Your data is also encrypted on the phone, with a key kept by the security chip (Android Keystore).',
    'Verrouiller avec Face ID, Touch ID ou l\'empreinte': 'Lock with Face ID, Touch ID or fingerprint',
    'À l\'ouverture et après 5 min en arrière-plan': 'On opening and after 5 min in the background',
    'Utilise une clé d\'accès (passkey) de cet appareil. C\'est un verrou d\'écran : garde aussi un code sur ton téléphone pour protéger les données elles-mêmes.': 'Uses a passkey on this device. It is a screen lock: also keep a passcode on your phone to protect the data itself.',
    'Cet appareil ne propose pas Face ID, Touch ID ni empreinte pour le web': 'This device does not offer Face ID, Touch ID or fingerprint for the web',
    'Activation annulée': 'Setup cancelled',
    'Verrouillage activé': 'Lock turned on',
    'Verrouillage désactivé': 'Lock turned off',
    'Touche « Pointer maintenant » pour l\'enregistrer à l\'heure réelle.': 'Tap “Clock now” to record it at the actual time.',
    'Ouvre Overclock pour la noter.': 'Open Overclock to record it.',
    'Pointer maintenant': 'Clock now',
    'Notifications activées': 'Notifications turned on',
    'Notifications refusées : active-les dans les réglages Android': 'Notifications refused: turn them on in Android settings',
    'Autoriser les notifications': 'Allow notifications',
    'Sur ce téléphone, les rappels sont de vraies notifications, programmées pour les 3 semaines à venir et mises à jour à chaque ouverture. Les rappels de pointage ont un bouton « Pointer maintenant ». Rien n\'est envoyé à un serveur.': 'On this phone, reminders are real notifications, scheduled for the next 3 weeks and updated each time you open the app. Clock reminders have a “Clock now” button. Nothing is sent to a server.',
    'Autre document': 'Other document',
    'Format non pris en charge : PDF ou image uniquement': 'Unsupported format: PDF or image only',
    'Ajouter un fichier': 'Add a file',
    'Prendre une photo': 'Take a photo',
    'Choisir un fichier': 'Choose a file',
    'Importer (JSON ou .ocbak)': 'Import (JSON or .ocbak)',
    'Mot de passe de la sauvegarde': 'Backup password',
    'Déchiffrement…': 'Decrypting…',
    'Mot de passe incorrect ou fichier abîmé': 'Wrong password or damaged file',
    'Chiffrement…': 'Encrypting…',
    'Mot de passe': 'Password',
    'Confirmer le mot de passe': 'Confirm password',
    'Au moins 10 caractères. Garde-le : sans lui, la sauvegarde est illisible.': 'At least 10 characters. Keep it: without it, the backup cannot be read.',
    'Au moins 10 caractères': 'At least 10 characters',
    'Les deux mots de passe sont différents': 'The two passwords differ',
    'Mot de passe des sauvegardes': 'Backup password',
    'Mot de passe enregistré : sauvegarde automatique activée': 'Password saved: automatic backup turned on',
    'Sauvegarde chiffrée': 'Encrypted backup',
    'Un fichier protégé par un mot de passe : illisible sans lui, restaurable sur n\'importe quel appareil avec « Importer ».': 'A password-protected file: unreadable without it, restorable on any device with “Import”.',
    'Choisis un mot de passe pour activer la sauvegarde automatique.': 'Choose a password to turn on automatic backup.',
    'Changer le mot de passe': 'Change password',
    'Choisir un mot de passe': 'Choose a password',
    'Sauvegarder et envoyer': 'Back up and send',
    'Télécharger une sauvegarde chiffrée': 'Download an encrypted backup',
    'Pour une copie hors du téléphone, « Sauvegarder et envoyer » propose Google Drive, ton e-mail, etc. Les fichiers joints (PDF, photos) ne sont pas inclus.': 'For a copy off the phone, “Back up and send” offers Google Drive, your email, etc. Attached files (PDFs, photos) are not included.',
    'Les fichiers joints (PDF, photos) ne sont pas inclus.': 'Attached files (PDFs, photos) are not included.',
    'Rappel en arrivant au bureau': 'Reminder when arriving at the office',
    'Bureau enregistré': 'Office saved',
    'Activé': 'On',
    'Arrivée et départ': 'Arrival and departure',
    'Rayon autour du bureau': 'Radius around the office',
    'Je suis au bureau : enregistrer cette position': 'I\'m at the office: save this position',
    'Quand tu arrives au bureau ou que tu en pars (du lundi au vendredi), le téléphone t\'envoie une notification pour pointer. La position est vérifiée par le téléphone : Overclock ne l\'enregistre pas en dehors du coffre chiffré et ne l\'envoie nulle part.': 'When you arrive at or leave the office (Monday to Friday), the phone sends you a notification to clock. The position is checked by the phone: Overclock only keeps it in the encrypted vault and never sends it anywhere.',
    'Android demande l\'accès à la position « Toujours » : c\'est nécessaire pour être prévenu quand l\'appli est fermée.': 'Android asks for “Allow all the time” location access: it is needed to be notified when the app is closed.',
    'Rappel de bureau indisponible': 'Office reminder unavailable',
    'Recherche de ta position…': 'Finding your position…',
    'Position introuvable : autorise la localisation et réessaie': 'Position not found: allow location and try again',
    'Lecture des données impossible : ': 'Could not read data: ', 'Enregistrement impossible : ': 'Could not save: ',
    'Appli Android': 'Android app', 'Télécharger l\'appli Android': 'Download the Android app',
    'Sur ton téléphone Android : ouvre le fichier téléchargé et autorise l\'installation pour cette source. Les mises à jour s\'installent par-dessus, sans perte de données.': 'On your Android phone: open the downloaded file and allow installs from that source. Updates install over the previous version, without data loss.',
    'Ajout des fichiers joints…': 'Adding attached files…', 'Fichier trop volumineux (300 Mo maximum)': 'File too large (300 MB maximum)',
    'La sauvegarde automatique contient tes saisies ; « Sauvegarder et envoyer » ajoute aussi les fichiers joints (bulletins, factures, demandes de congé).': 'The automatic backup holds your entries; “Back up and send” also adds attached files (payslips, receipts, leave requests).',
    'Pour une copie hors du téléphone, « Sauvegarder et envoyer » propose Google Drive, ton e-mail, etc. La sauvegarde automatique contient tes saisies ; « Sauvegarder et envoyer » ajoute aussi les fichiers joints (bulletins, factures, demandes de congé).': 'For a copy off the phone, “Back up and send” offers Google Drive, your email, etc. The automatic backup holds your entries; “Back up and send” also adds attached files (payslips, receipts, leave requests).',
    'Elle contient tes saisies et les fichiers joints (bulletins, factures, demandes de congé).': 'It holds your entries and attached files (payslips, receipts, leave requests).',
    'Déduire les pauses WC du temps travaillé': 'Deduct restroom breaks from worked time',
    'Désactivé par défaut : un passage aux toilettes n\'est pas une pause et reste du temps de travail. Les pauses WC restent affichées à part.': 'Off by default: a restroom visit is not a break and remains working time. Restroom breaks are still shown separately.',
    'Démarrage rapide': 'Quick start',
    'Importer mon dernier bulletin (PDF)': 'Import my latest payslip (PDF)',
    'Je préfère tout saisir': 'I\'d rather type everything',
    'Remplir depuis mon bulletin': 'Fill in from my payslip',
    'Il faut le PDF du bulletin': 'The payslip PDF is needed',
    'Bulletin illisible (PDF scanné ?) : on passe à la saisie': 'Unreadable payslip (scanned PDF?): switching to manual entry',
    'Ce que j\'ai trouvé': 'What I found',
    'Vérifier et compléter': 'Check and complete',
    'Salaire brut annuel (base × 12)': 'Annual gross salary (base × 12)',
    'Mutuelle, part salariale': 'Health insurance, employee share',
    'Taux de prélèvement à la source': 'Withholding tax rate',
    'à compléter': 'to complete',
    'Le salaire annuel est calculé avec 12 mois : si tu as un 13e mois ou des primes fixes, ajuste-le à l\'étape suivante. Tout reste modifiable dans Réglages.': 'The annual salary is computed over 12 months: if you have a 13th month or fixed bonuses, adjust it in the next step. Everything stays editable in Settings.',
    'Le fichier est lu dans ton navigateur et rangé dans Docs : rien n\'est envoyé. Les numéros sensibles (sécurité sociale, IBAN) ne sont pas repris.': 'The file is read in your browser and stored in Docs: nothing is sent. Sensitive numbers (social security, IBAN) are not kept.',
    'Importe ton dernier bulletin de salaire en PDF : l\'appli y lit ton nom, ton entreprise, ta date d\'entrée, ta convention collective, ton statut, ton salaire, ta mutuelle, ton transport et ton taux d\'impôt, puis préremplit l\'assistant. Tu vérifies et tu complètes ensuite.': 'Import your latest payslip as a PDF: the app reads your name, company, start date, collective agreement, status, salary, health insurance, transport and tax rate, then pre-fills the assistant. You then check and complete.',
    'Nom et prénom': 'Name',
    'Bulletins': 'Payslips', 'Voir le bulletin (PDF)': 'View payslip (PDF)', 'Voir tous les bulletins PDF': 'View all payslip PDFs', 'Bulletin PDF': 'Payslip PDF', 'Pas encore de PDF pour ce mois': 'No PDF for this month yet', 'Voir': 'View',
    'Remplacer le PDF': 'Replace PDF', 'Joindre le PDF': 'Attach PDF', 'Enregistre le bulletin pour joindre son PDF.': 'Save the payslip to attach its PDF.', 'Bulletin PDF enregistré': 'Payslip PDF saved', '· PDF': '· PDF',
  };

  const MONTHS_FR = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre';
  // Patterns tried on the whole string (anchored)
  const RX = [
    [/^dont (.+) un dimanche ou un jour férié, majoré en plus$/, 'of which $1 on a Sunday or public holiday, extra rate'], [/^Dimanches et fériés : (.+), majoration en plus (.+)$/, 'Sundays and holidays: $1, extra $2'], [/^majoration en plus (.+)$/, 'extra $1'], [/^dim\. (.+)$/, 'Sun. $1'], [/^\+ (\d+) % en plus$/, '+$1% on top'], [/^\+ (\d+) % en plus, puis \+ (\d+) % à partir du (\d+)e jour dans l'année \(article 6\.3\)$/, '+$1% on top, then +$2% from day $3 in the year (article 6.3)'],
    [/^Il reste (.+) : après l'enregistrement, tu choisis de les garder ou de les oublier\.$/, '$1 left over: after saving, you choose to keep or drop it.'], [/^Il reste (.+) sur ton heure sup du (.+)\. Tu en fais quoi \?$/, '$1 left over from your overtime on $2. What do you want to do with it?'],
    [/^Ce mois reprend aussi ce qui date d'après l'arrêt précédent, depuis le (.+)\.$/, 'This month also includes what came after the previous closing, from $1.'], [/^Arrêtés au (.+)$/, 'Closed on $1'], [/^Reporté sur la paie de (.+) :$/, 'Moved to the $1 payroll:'], [/^Passera sur (.+)$/, 'Will go to $1'], [/^paie de (.+)$/, '$1 payroll'],
    [/^Tout ce qui est daté jusqu'à ce jour reste sur (.+)\. Tout ce qui vient après passe sur (.+), dans l'appli comme dans le mail\.$/, 'Everything dated up to this day stays in $1. Anything later goes to $2, in the app and in the email.'],
    [/^Comptes arrêtés au (.+) : cette ligne passe sur (.+)\.$/, 'Accounts closed on $1: this entry goes to $2.'], [/^Comptes arrêtés au (.+) : choisis (.+) si cette ligne n'était pas dans le récap envoyé\.$/, 'Accounts closed on $1: pick $2 if this entry was not in the summary already sent.'],
    [/^Déplacer (\d+) dépenses? vers la note de frais de (.+) \?$/, 'Move $1 expense(s) to the $2 expense report?'], [/^Rouvrir les comptes de (.+) \? Les heures et la prime reviennent sur ce mois\. Les dépenses déjà déplacées restent où elles sont\.$/, 'Reopen the accounts for $1? Hours and bonus come back to this month. Expenses already moved stay where they are.'],
    [/^(\d+) lignes?$/, (_, n) => n + (n != 1 ? ' entries' : ' entry')],
    [/^(\d+) documents?$/, (_, n) => n + (n != 1 ? ' documents' : ' document')],
    [/^(\d+) congés? liés?$/, (_, n) => n + (n > 1 ? ' linked leaves' : ' linked leave')],
    [/^Autres \((\d+) clients\)$/, 'Others ($1 clients)'],
    [/^Impôt à la source \((.+) %\)$/, 'Income tax withheld ($1%)'],
    [/^Importer (\d+) lignes depuis ce fichier \?$/, 'Import $1 entries from this file?'], [/^Importer (\d+) lignes et (\d+) fichiers? depuis ce fichier \?$/, 'Import $1 entries and $2 file(s) from this file?'], [/^Fichiers (\d+)$/, 'Files $1'],
    [/^sur (\d+) bulletins?$/, (_, n) => 'over ' + n + (n > 1 ? ' payslips' : ' payslip')],
    [/^Note de frais (.+)$/, 'Expense report $1'],
    [/^Note de (\S+)$/, 'Expense report · $1'],
    [/^après (.+) posés à venir$/, 'after $1 booked ahead'],
    [/^au (\d\d\/\d\d)$/, 'as of $1'],
    [/^avant le (.+)$/, 'before $1'],
    [/^avant juin (\d{4})$/, 'before June $1'],
    [/^acquis (.+)$/, 'earned $1'],
    [/^jusqu'au (.+)$/, 'until $1'],
    [/^(.+) \(estimé\)$/, '$1 (estimated)'],
    [/^Envoi impossible \((.*)\)$/, 'Upload failed ($1)'],
    [/^Au travail depuis (.+)$/, 'At work since $1'], [/^En pause depuis (.+) \((.+)\)$/, 'On break since $1 ($2)'], [/^Pause WC depuis (.+) \((.+)\)$/, 'Restroom break since $1 ($2)'], [/^Journée terminée à (.+)$/, 'Day finished at $1'],
    [/^(.+) pointée à (.+)$/, (_, a, b) => ({ 'Arrivée': 'Clock-in', 'Pause': 'Break', 'Pause WC': 'Restroom break', 'Reprise': 'Back to work', 'Départ': 'Clock-out' }[a] || a) + ' recorded at ' + b], [/^Pointage du (.+)$/, 'Time clock · $1'], [/^Cette semaine : (.+) travaillées$/, 'This week: $1 worked'], [/^(\d+) fois$/, (_, n) => n + (n != 1 ? ' times' : ' time')],
    [/^Ton bulletin de (.+) devrait être arrivé : importe-le\.$/, 'Your $1 payslip should have arrived: import it.'], [/^Vers le (\d+)e jour ouvré du mois$/, 'Around working day $1 of the month'],
    [/^(\d+) lignes? reconnues?$/, (_, n) => n + (n != 1 ? ' rows recognised' : ' row recognised')], [/^Importer (\d+) interventions? \?$/, (_, n) => 'Import ' + n + (n != 1 ? ' interventions?' : ' intervention?')], [/^(\d+) interventions? importées?$/, (_, n) => n + (n != 1 ? ' interventions imported' : ' intervention imported')],
    [/^(.+) travaillées$/, '$1 worked'], [/^, soit (.+) de plus que ta journée de (.+)\. Créer une heure sup \?$/, ', i.e. $1 more than your $2 working day. Create overtime?'], [/^, soit (.+) de plus que ta journée de (.+)\. Que faire de ce temps \?$/, ', i.e. $1 more than your $2 working day. What should this time count as?'],
    [/^(\d\dh\d\d) (Arrivée|Pause WC|Pause|Reprise|Départ)$/, (_, h, k) => h + ' ' + ({ 'Arrivée': 'Clock in', 'Pause WC': 'Restroom', 'Pause': 'Break', 'Reprise': 'Back', 'Départ': 'Clock out' })[k]],
    [/^Étape (\d+) sur (\d+)$/, 'Step $1 of $2'], [/^✓ (.+) importé\. Tu peux en importer un autre\.$/, '✓ $1 imported. You can import another one.'],
    [/^Il te reste (.+) à rattraper\.$/, 'You still have $1 to make up.'], [/^Tu as (.+) d'avance\.$/, 'You are $1 ahead.'], [/^(\d+) j pointés$/, '$1 days clocked'], [/^HS (.+)$/, 'OT $1'],
    [/^Semaine (\d.*) \/ (.+)$/, 'Week $1 / $2'], [/^(\d+) dépassements? à traiter$/, (_, n) => n + (n != 1 ? ' extra-time days to settle' : ' extra-time day to settle')], [/^ : choisis heure sup, temps de travail ou ignorer\.$/, ': choose overtime, working time or ignore.'],
    [/^\. Que faire de ce temps \?$/, '. What should this time count as?'], [/^Heure sup enregistrée · le reste \((.+)\) va dans ton temps de travail$/, 'Overtime saved · the rest ($1) goes to your working time'], [/^Heure sup (\d.*)$/, 'Overtime $1'], [/^\s*\((.+) d'heure sup saisie\)$/, '($1 of overtime entered)'],
    [/^Seuls les jours pointés et terminés comptent\. Attendu : (.+) par jour ouvré, la moitié pour une demi-journée de congé, rien le week-end, les jours fériés et les jours de congé\. Une heure sup créée sort du solde ; si tu l'arrondis à l'heure inférieure, tu choisis de garder ou d'oublier le reste\.$/, 'Only clocked and finished days count. Expected: $1 per working day, half for a half day of leave, nothing on weekends, public holidays and leave days. Overtime you create leaves the balance; if you round it down, you choose to keep or drop the rest.'],
    [/^⚠ (.+) d'heures sup non autorisées par ton employeur : elles risquent de ne pas être payées\.(?: (.+) d'heures sup encore à faire valider\.)?$/, (_, a, b) => '⚠ ' + a + ' of overtime not authorised by your employer: it may not be paid.' + (b ? ' ' + b + ' of overtime still to be approved.' : '')], [/^(.+) d'heures sup encore à faire valider\.$/, '$1 of overtime still to be approved.'],
    [/^Active · dernière synchro (.+)$/, 'On · last sync $1'], [/^Serveur injoignable \((.+)\)$/, 'Server unreachable ($1)'],
    [/^à (\d+) %$/, 'at $1%'], [/^HS (\d+) %$/, 'OT $1%'], [/^HS (\d+) % \(heures\)$/, 'OT $1% (hours)'], [/^Heures à (\d+) %$/, 'Hours at $1%'], [/^dont (\d+) %$/, 'of which $1%'], [/^(\d+) %$/, '$1%'],
    [/^(\d+) % pour les (.+) premières heures au-delà de 35 h par semaine, (\d+) % ensuite$/, '$1% for the first $2 hours beyond 35 h per week, $3% after that'], [/^(.+) utilisées en (\d{4})$/, '$1 used in $2'],
    [/^(\d+) j pour toi$/, '$1 d for you'], [/(\d+) j après (\d+) ans( \(si (\d+) ans ou plus\))?/g, (_, j, a, x, ag) => j + ' d after ' + a + ' years' + (ag ? ' (if aged ' + ag + '+)' : '')],
    [/^(⚠ )?Contingent annuel (dépassé|bientôt atteint) : (.+) \/ (\d+) h en (\d{4})\.$/, (_, w, st, a, b, y) => (w || '') + 'Annual overtime quota ' + (st === 'dépassé' ? 'exceeded' : 'almost reached') + ': ' + a + ' / ' + b + ' h in ' + y + '.'],
    [/^\s*: choisis heure sup, temps de travail ou ignorer\.$/, ': choose overtime, working time or ignore.'],
    [/^Fichier reçu : (.+)\. Où le ranger \?$/, 'File received: $1. Where should it go?'], [/^Enregistré dans Documents\/Overclock : (.+)$/, 'Saved in Documents/Overclock: $1'],
    [/^Automatique chaque jour dans Documents\/Overclock, les 7 dernières sont gardées( · dernière : (.+))?$/, (_, x, d) => 'Automatic every day in Documents/Overclock, the last 7 are kept' + (d ? ' · last: ' + d : '')],
    [/^Lecture des données impossible : (.*)$/, 'Could not read data: $1'], [/^Enregistrement impossible : (.*)$/, 'Could not save: $1'], [/^Rappel de bureau indisponible : (.*)$/, 'Office reminder unavailable: $1'],
    [/^Version (v[\d.]+) : données chiffrées, verrouillage par empreinte, vraies notifications, rappel au bureau\.$/, 'Version $1: encrypted data, fingerprint lock, real notifications, office reminder.'],
    [/^Bulletin de paie (.+)$/, 'Payslip $1'],
    [/^Bulletin (.+) enregistré et rempli depuis le PDF$/, 'Payslip $1 saved and filled from the PDF'],
  ];
  // Fragments replaced anywhere in a string, in this order
  const FRAG = [
    ['Heures sup, astreintes, congés et salaire · généré le ', 'Overtime, on-call, leave and salary · generated on '], [/^Récap /, 'Summary '],
    ['Heures majorées · paie de ', 'Overtime · payroll of '], ['Dont heures sup ', 'Overtime '], [' · astreinte ', ' · on-call '], ['Bulletin : ', 'Payslip: '],
    [/(\d+) j de téléphone, dont /, (_, n) => n + (n != 1 ? ' on-call days, incl. ' : ' on-call day, incl. ')], [' week-end ou férié', ' weekend or holiday'], [/(\d+) j de téléphone/, (_, n) => n + (n != 1 ? ' on-call days' : ' on-call day')], [' · payé ', ' · paid '], [' · estimée', ' · estimated'],
    ['bulletin · estimé ', 'payslip · estimated '], [/^brut, /, 'gross, '], [/^brut /, 'gross '], [' · après impôt', ' · after tax'], [' / mois', ' / month'],
    [/(\d+) notes? à remettre/g, (_, n) => n + (n > 1 ? ' reports to hand in' : ' report to hand in')], [/(\d+) factures? manquantes?/g, (_, n) => n + (n > 1 ? ' missing receipts' : ' missing receipt')],
    [/ du (\d\d\/\d\d\/\d{4}) à ajouter\./g, ' ($1) to add.'], [/ du (\d\d\/\d\d\/\d{4})$/, ' ($1)'],
    ['(½ après-midi)', '(½ afternoon)'], ['(½ matin)', '(½ morning)'], [' (matin)', ' (morning)'], [' (après-midi)', ' (afternoon)'],
    [/^eff\. /, 'actual '], [/^Paie de /, 'Payroll of '], [/^Semaine du /, 'Week of '], [/ à (\d+) %/g, ' at $1%'], [/^à (\d+) %/, 'at $1%'],
    [' · prime ', ' · allowance '], [/(\d+) jours? · /, (_, n) => n + (n != 1 ? ' days · ' : ' day · ')],
    [/^Taux horaire /, 'Hourly rate '], [/HS (\d+) %/g, 'OT $1%'], ['Total variable estimé : ', 'Estimated variable pay: '], ['Brut du bulletin : ', 'Payslip gross: '],
    [' de congés payés décomptés', ' of paid leave deducted'], [' de congé spécial', ' of special leave'], [/ \(vendredi compté (\S+) j\)/, ' (Friday counts $1 d)'], ['Férié non décompté : ', 'Public holiday not deducted: '],
    [' d\'absence, solde de congés payés inchangé', ' of absence, paid-leave balance unchanged'], [/^Environ /, 'About '], [' net après impôt', ' net after tax'], ['Durée des plages : ', 'Time-slot total: '],
    [/^(\d+) dépenses?/, (_, n) => n + (n > 1 ? ' expenses' : ' expense')], [' · remise à ', ' · handed to '], [/ le (\d\d\/\d\d\/\d{4})/, ' on $1'], ['la comptabilité', 'accounting'],
    [' sans facture : ajoute-la ou coche « facture papier » avant de remettre la note.', ' without a receipt: add it or tick “paper receipt” before handing in the report.'],
    [' sans facture. Marquer quand même la note comme remise ?', ' without a receipt. Mark the report as handed in anyway?'], ['Annuler la remise (', 'Undo hand-in ('], [/^Remise à /, 'Hand in to '], [' aujourd\'hui', ' today'],
    ['€ · pas encore dans tes notes de frais.', '€ · not in your expense reports yet.'], ['✓ facture : ', '✓ receipt: '], ['Note de frais · ', 'Expense report · '], ['Note de frais – ', 'Expense report – '],
    [/^calculée /, 'calculated '], [/^estimé /, 'estimated '], [/^solde actuel /, 'current balance '], [/^temps médian /, 'median time '], [' au total', ' in total'],
    ['Ton prochain tour : ', 'Your next turn: '], ['Mois : ', 'Month: '], ['Motif / précisions : ', 'Reason / details: '], ['Justificatif : ', 'Receipt: '], [/^Sous-total /, 'Subtotal '],
    ['Fichier téléchargé : ', 'File downloaded: '], ['Export impossible : ', 'Export failed: '], ['Impossible d\'afficher le document : ', 'Could not display the document: '],
    [/^Demande de congé /, 'Leave request '], [/^Demande d'absence signée$/, 'Signed absence request'], [/^Note_de_frais_/, 'Expense_report_'], [/^Demande_absence_/, 'Absence_request_'],
    [/ travaillées, soit /, ' worked, i.e. '], [/ de plus que ta journée de /, ' more than your working day of '], [' · pauses ', ' · breaks '], [/^réel /, 'actual '],
    [/(\d) Mo\b/g, '$1 MB'], [/(\d) Ko\b/g, '$1 KB'], [/(\d) j(?![\wÀ-ÿ'’])/g, '$1 d'],
  ];

  const DICTS = { en: { EN, RX, FRAG } };
  const cache = new Map();
  function t(s) {
    if (lang === 'fr' || s == null) return s;
    s = String(s); if (!/[A-Za-zÀ-ÿ]/.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    const D = DICTS[lang]; const k = s.trim(); let out;
    if (Object.prototype.hasOwnProperty.call(D.EN, k)) out = s.replace(k, D.EN[k]);
    else {
      const hit = D.RX.find(([re]) => re.test(k));
      if (hit) out = s.replace(k, k.replace(hit[0], hit[1]));
      else { out = s; for (const [a, b] of D.FRAG) out = typeof a === 'string' ? out.split(a).join(b) : out.replace(a, b); }
    }
    if (cache.size > 5000) cache.clear();
    cache.set(s, out); return out;
  }

  // Translate a DOM subtree: text nodes and a few attributes. Nodes inside [data-raw] are left as typed by the user.
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  function skip(el) { return !el || el.closest('script,style,textarea,[data-raw],[contenteditable]'); }
  function apply(root) {
    if (lang === 'fr' || !root) return;
    if (root.nodeType === 3) { if (!skip(root.parentElement)) { const v = t(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || skip(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (skip(n.parentElement)) continue; const v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    const els = [root, ...root.querySelectorAll('[placeholder],[aria-label],[title],option')];
    for (const el of els) { for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v) { const x = t(v); if (x !== v) el.setAttribute(a, x); } } }
  }
  function start() {
    document.documentElement.lang = lang;
    if (lang === 'fr') return;
    apply(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') apply(m.target); else m.addedNodes.forEach(apply); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function add(d) { for (const k of Object.keys(d)) if (!Object.prototype.hasOwnProperty.call(DICTS.en.EN, k)) DICTS.en.EN[k] = d[k]; cache.clear(); }
  function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); }
  // Wrap the native dialogs too (used for a few confirmations)
  const _confirm = window.confirm.bind(window), _alert = window.alert.bind(window);
  window.confirm = m => _confirm(t(m)); window.alert = m => _alert(t(m));

  window.I18N = { get lang() { return lang; }, t, apply, start, setLang, add };
  window.t = t;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
