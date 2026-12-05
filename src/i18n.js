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
  };

  const MONTHS_FR = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre';
  // Patterns tried on the whole string (anchored)
  const RX = [
    [/^(\d+) lignes?$/, (_, n) => n + (n != 1 ? ' entries' : ' entry')],
    [/^(\d+) documents?$/, (_, n) => n + (n != 1 ? ' documents' : ' document')],
    [/^(\d+) congés? liés?$/, (_, n) => n + (n > 1 ? ' linked leaves' : ' linked leave')],
    [/^Autres \((\d+) clients\)$/, 'Others ($1 clients)'],
    [/^Impôt à la source \((.+) %\)$/, 'Income tax withheld ($1%)'],
    [/^Importer (\d+) lignes depuis ce fichier \?$/, 'Import $1 entries from this file?'],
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
  ];
  // Fragments replaced anywhere in a string, in this order
  const FRAG = [
    ['Heures sup, astreintes, congés et salaire · généré le ', 'Overtime, on-call, leave and salary · generated on '], [/^Récap /, 'Summary '],
    ['Heures majorées · paie de ', 'Overtime · payroll of '], ['Dont heures sup ', 'Overtime '], [' · astreinte ', ' · on-call '], ['Bulletin : ', 'Payslip: '],
    [' j de téléphone, dont ', ' on-call days, incl. '], [' week-end ou férié', ' weekend or holiday'], [' j de téléphone', ' on-call days'], [' · payé ', ' · paid '], [' · estimée', ' · estimated'],
    ['bulletin · estimé ', 'payslip · estimated '], [/^brut, /, 'gross, '], [/^brut /, 'gross '], [' · après impôt', ' · after tax'], [' / mois', ' / month'],
    [/(\d+) notes? à remettre/g, (_, n) => n + (n > 1 ? ' reports to hand in' : ' report to hand in')], [/(\d+) factures? manquantes?/g, (_, n) => n + (n > 1 ? ' missing receipts' : ' missing receipt')],
    [/ du (\d\d\/\d\d\/\d{4}) à ajouter\./g, ' ($1) to add.'], [/ du (\d\d\/\d\d\/\d{4})$/, ' ($1)'],
    ['(½ après-midi)', '(½ afternoon)'], ['(½ matin)', '(½ morning)'], [' (matin)', ' (morning)'], [' (après-midi)', ' (afternoon)'],
    [/^eff\. /, 'actual '], [/^Paie de /, 'Payroll of '], [/^Semaine du /, 'Week of '], [/ à (25|50) %/g, ' at $1%'], [/^à (25|50) %/, 'at $1%'],
    [' · prime ', ' · allowance '], [/(\d+) jours? · /, (_, n) => n + (n != 1 ? ' days · ' : ' day · ')],
    [/^Taux horaire /, 'Hourly rate '], [/HS (25|50) %/g, 'OT $1%'], ['Total variable estimé : ', 'Estimated variable pay: '], ['Brut du bulletin : ', 'Payslip gross: '],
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
  function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); }
  // Wrap the native dialogs too (used for a few confirmations)
  const _confirm = window.confirm.bind(window), _alert = window.alert.bind(window);
  window.confirm = m => _confirm(t(m)); window.alert = m => _alert(t(m));

  window.I18N = { get lang() { return lang; }, t, apply, start, setLang };
  window.t = t;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
