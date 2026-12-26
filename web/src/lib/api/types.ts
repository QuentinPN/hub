// DTO renvoyés par l'API Go (server/internal/api). Toute modification doit rester alignée
// avec les structs Go : le navigateur ne reçoit jamais de secret, seulement des valeurs masquées.

export type ServiceStatus = 'online' | 'degraded' | 'down' | 'unknown' | 'config_required';

export interface ServiceSummary {
	slug: string;
	name: string;
	monogram: string;
	/** Référence d'une icône selfh.st embarquée ; null : monogramme. */
	icon: string | null;
	color: string;
	category: string;
	hostId: string;
	status: ServiceStatus;
	latencyMs: number | null;
	note: string;
	favorite: boolean;
	/** L'adresse à ouvrir, une fois donnée par l'utilisateur. */
	url?: string | null;
}

export interface Session {
	title: string;
	subtitle: string;
	device: string;
	progress: number;
	durationLabel: string;
	transcoding: boolean;
	/** Images de sessionsSlug, à demander par posterUrl : l'affiche et le fond de ce qui joue. */
	poster?: string;
	backdrop?: string;
}

export interface UpcomingItem {
	title: string;
	detail: string;
	when: string;
	kind: 'episode' | 'movie';
	tone: string;
	/** Lu par une connexion : la page écrit la date elle-même, à l'heure de celui qui regarde. */
	at?: string;
	/** L'image à demander, et le service qui la tient. */
	poster?: string;
	source?: string;
}

export interface DownloadCard {
	slug: string;
	label: string;
	headline: string;
	note: string;
	state: WidgetState;
	dataAt: string | null;
}

export interface HostMetric {
	label: string;
	percent: number;
}

export interface Host {
	id: string;
	name: string;
	os: string;
	containers: number;
	reachable: boolean;
	lastSeenLabel: string;
	metrics: HostMetric[];
}

export interface LayoutRow {
	id: string;
	visible: boolean;
	/** Les sources écartées, par service ou hôte : elles restent valables après un scan. */
	excluded: string[];
}

export interface HomeLayout {
	rows: LayoutRow[];
	choices: Record<string, { id: string; label: string }[]>;
}

export interface Home {
	/** Les rangées visibles, dans l'ordre choisi. */
	rows?: string[];
	summary: { online: number; total: number };
	sessions: Session[];
	/** Le service qui les fournit, dès qu'une vraie connexion les lit. */
	sessionsSlug?: string;
	/** Du même service : le bandeau a encore quelque chose à dire quand rien ne joue. */
	lastAdded?: MediaItem;
	library?: { movies: number; series: number; episodes: number };
	favorites: ServiceSummary[];
	/** Tous les services tant qu'aucun favori n'est choisi, sinon vide. */
	services: ServiceSummary[];
	upcoming: UpcomingItem[];
	/** Les derniers ajouts d'une bibliothèque, de la première connexion qui les lit. */
	latest?: MediaItem[];
	latestSlug?: string;
	downloads?: DownloadCard[];
	hosts: Host[];
}

export interface KeyValue {
	label: string;
	value: string;
	mono?: boolean;
}

export interface ServiceDetail extends ServiceSummary {
	version: string;
	tint: string;
	stats: { value: string; label: string }[];
	upcoming: UpcomingItem[];
	identification: KeyValue[];
	access: KeyValue[];
	connection: KeyValue[];
	/** Le reste n'existe que pour un service découvert. */
	discovered?: boolean;
	hidden?: boolean;
	ports?: number[];
	urlCheck?: UrlCheck;
	project?: ProjectRef;
	links?: ProjectRef[];
	linkable?: ProjectRef[];
	widget?: WidgetInfo;
}

export interface StatusCheck {
	id: string;
	name: string;
	level: 'ok' | 'warn' | 'bad';
	detail: string;
	since: string | null;
	/** La section ou la page qui aide : hosts, widgets, services. */
	link?: string;
}

/** « État de Hub » : vu par le serveur. */
export interface HubStatus {
	version: string;
	startedAt: string | null;
	dbLatencyMs: number;
	migrationsApplied: number;
	migrationsExpected: number;
	pages: number;
	problems: number;
	checks: StatusCheck[];
}

export interface SectionNotice {
	slug: string;
	name: string;
	state: WidgetState;
	dataAt: string | null;
}

/** Commun aux pages : toConnect remplit la page tant que rien de sien n'est connecté. */
export interface SectionBase {
	connected: number;
	notices: SectionNotice[];
	toConnect: WidgetRow[];
}

export interface MediaPage extends SectionBase {
	sessions: Session[];
	sessionsSlug?: string;
	upcoming: UpcomingItem[];
	latest: MediaItem[];
	latestSlug?: string;
	requests: NonNullable<WidgetConnection['data']['requests']> | null;
	requestsSlug?: string;
	requestsUrl: string | null;
	library: NonNullable<WidgetConnection['data']['library']> | null;
	services: ServiceSummary[];
}

export interface Torrent {
	name: string;
	progress: number;
	downSpeed: number;
	/** En secondes ; 0 sans estimation. */
	eta: number;
	state: string;
}

export interface QueueItem {
	title: string;
	detail: string;
	status: string;
	problem: boolean;
}

/** La seule page où des noms de torrents et de releases arrivent au navigateur. */
export interface DownloadsPage extends SectionBase {
	transfer: NonNullable<WidgetConnection['data']['transfer']> | null;
	transferSlug?: string;
	transferHost?: string;
	torrents: Torrent[];
	queue: QueueItem[];
	cards: DownloadCard[];
}

export interface InfraHost extends AgentHost {
	services: number;
	metrics?: HostMetric[] | null;
}

export interface InfraPage {
	/** Une connexion peut donner CPU, mémoire et disque. */
	hasMetrics?: boolean;
	hosts: InfraHost[];
	total: number;
	watch: ServiceSummary[];
	groups: { hostId: string; name: string; services: ServiceSummary[] }[];
}

/** Vide : Hub ne propose rien, ou n'a plus le connecteur d'une connexion gardée (Seerr). */
export type WidgetSupport = 'ready' | 'planned' | 'link' | '';

export type WidgetReadState = 'ok' | 'auth' | 'cert' | 'unreachable' | 'unexpected';

/** Les deux derniers sont décidés par le serveur d'après le service tel qu'il est maintenant. */
export type WidgetState = WidgetReadState | 'stopped' | 'address_changed' | 'unsupported';

export interface WidgetManifest {
	kind: string;
	name: string;
	/** « password » : un compte plutôt qu'une clé. */
	auth?: 'password';
	keyHelp: string;
	/** Les requêtes du connecteur, et rien d'autre. */
	reads: string[];
	/** Une partie de ces requêtes change quelque chose chez le service. */
	writes?: boolean;
	/** Le service peut prévenir Hub de ses changements par webhook. */
	webhook?: boolean;
	/** Le rythme que le panneau propose d'abord, l'un de refreshChoices. */
	defaultRefresh?: number;
	widgets: { id: string; label: string; where: string }[];
}

export interface WidgetOption {
	id: string;
	label: string;
	choices: { value: string; label: string }[];
}

/** Jamais la clé : seulement ses derniers caractères. */
export interface WidgetConnection {
	state: WidgetState;
	keyHint: string;
	refreshSeconds: number;
	enabled: string[];
	options: Record<string, string>;
	dataAt: string | null;
	checkedAt: string | null;
	failingSince: string | null;
	/** Présent pour un connecteur qui reçoit un webhook ; jamais le secret. */
	webhook?: { configured: boolean };
	/** Request : faux pour une clé en lecture seule (relevé à l'enregistrement) ; absent : inconnu, la clé peut agir. */
	canAct?: boolean;
	data: {
		sessions?: Session[];
		latest?: MediaItem[];
		library?: { movies: number; series: number; episodes: number };
		calendar?: UpcomingItem[];
		queue?: { total: number; downloading: number; problems: number };
		/** Request : les compteurs, puis ce qui se lit ensuite (voir les types plus bas). */
		requests?: RequestCounts;
		pending?: PendingRequests;
		recent?: RecentRequests;
		issues?: IssueList;
		stats?: RequestStats;
		indexers?: { enabled: number; failing: number };
		systems?: { name: string; status: string; cpu: number; memory: number; disk: number }[];
		transfer?: { downSpeed: number; upSpeed: number; downloading: number; connection: string };
	};
}

export type RequestMediaType = 'movie' | 'tv';

export type RequestStatus =
	'pending' | 'approved' | 'declined' | 'cancelled' | 'sent' | 'failed' | 'available';

/** `pendingApprovals` est null quand le compte ne voit pas les approbations. */
export interface RequestCounts {
	pendingApprovals: number | null;
	mineActive: number;
	openIssues: number;
}

export interface PendingRequest {
	id: number;
	mediaType: RequestMediaType;
	tmdbId: number;
	title: string;
	year?: number;
	poster?: string;
	requestedBy: string;
	is4k: boolean;
	seasons: number[];
	createdAt: string;
}

/** Une seule page : `total` peut dépasser le nombre d'éléments. */
export interface PendingRequests {
	total: number;
	items: PendingRequest[];
}

export interface RecentRequests {
	items: {
		id: number;
		mediaType: RequestMediaType;
		tmdbId: number;
		title: string;
		year?: number;
		poster?: string;
		requestedBy: string;
		status: RequestStatus;
		/** Motif d'échec ou de refus, absent sans. */
		reason?: string;
		updatedAt: string;
	}[];
}

export type IssueType = 'video' | 'audio' | 'subtitles' | 'other';

export interface IssueList {
	total: number;
	items: {
		id: number;
		type: IssueType;
		title: string;
		mediaType: RequestMediaType;
		poster?: string;
		createdBy: string | null;
		season?: number;
		episode?: number;
		createdAt: string;
	}[];
}

export interface RequestStats {
	total: number;
	/** Douze mois, le plus ancien d'abord. */
	byMonth: { month: string; count: number }[];
	byType: { movie: number; tv: number };
	byQuality: { standard: number; fourK: number };
	medianAvailableSeconds: number | null;
	medianApprovalSeconds: number | null;
	topMembers: { name: string; count: number }[];
}

/** Le statut que la recherche donne à un titre ; null : pas encore demandé. */
export type SearchStatus =
	'available' | 'partial' | 'downloading' | 'requested' | 'pending' | 'declined';

export interface RequestSearchItem {
	mediaType: RequestMediaType;
	tmdbId: number;
	title: string;
	year?: number;
	poster?: string;
	status: SearchStatus | null;
}

export interface WebhookSecret {
	url: string;
	secret: string;
}

export interface MediaItem {
	title: string;
	detail: string;
	kind: 'episode' | 'movie';
	addedAt: string;
	poster?: string;
}

export interface WidgetInfo {
	support: WidgetSupport;
	manifest?: WidgetManifest;
	refreshChoices?: number[];
	connection?: WidgetConnection;
}

export interface WidgetRow {
	slug: string;
	name: string;
	monogram: string;
	icon: string | null;
	color: string;
	hostId: string;
	hasUrl: boolean;
	support: WidgetSupport;
	/** Le connecteur de la connexion, absent tant que le service n'est pas connecté. */
	kind?: string;
	/** Vide tant que le service n'est pas connecté. */
	state: WidgetState | '';
	dataAt: string | null;
	failingSince: string | null;
	/** Request : faux pour une clé en lecture seule (relevé à l'enregistrement) ; absent : inconnu, la clé peut agir. */
	canAct?: boolean;
}

export interface WidgetTest {
	result: WidgetReadState;
	latencyMs: number;
	note?: string;
	options?: WidgetOption[];
}

export interface WidgetSave {
	/** Vide : la clé enregistrée reste. */
	apiKey: string;
	/** Avec le mot de passe, pour un service qui demande un compte. */
	identity?: string;
	widgets: string[];
	refreshSeconds: number;
	options: Record<string, string>;
}

export interface WidgetSaved {
	saved: boolean;
	result: WidgetReadState;
	service?: ServiceDetail;
}

export type UrlResult = 'ok' | 'auth' | 'cert' | 'unreachable' | 'error';

export interface UrlCheck {
	result: UrlResult;
	status: number;
	latencyMs: number;
	checkedAt: string | null;
	certPinned: boolean;
}

export interface UrlCheckResponse {
	saved: boolean;
	result: UrlResult;
	status: number;
	latencyMs: number;
	certSha256?: string;
	certName?: string;
}

export interface ProjectRef {
	key: string;
	containers: number;
}

export interface ServiceEdit {
	name: string;
	category: string;
	icon: string;
	hidden: boolean;
	links: string[];
}

/** Ce que devient un service Compose mis à part de son projet. */
export interface ServiceSplit {
	service: string;
	name: string;
	category: string;
}

export interface HiddenGroup {
	hostId: string;
	key: string;
	reason: 'agent' | 'database' | 'self' | 'temporary' | 'user' | 'service';
	containers: number;
}

/** Décidé par le serveur, pour que tous les écrans s'accordent sur « agent parti ». */
export type AgentState =
	'none' | 'pending' | 'connected' | 'docker_down' | 'offline' | 'expired' | 'revoked';

/** Dates ISO : l'UI écrit elle-même « il y a 8 s » et le tient à jour. */
export interface AgentHost {
	id: string;
	name: string;
	os: string;
	arch: string;
	state: AgentState;
	agentVersion: string;
	dockerVersion: string;
	lastSeenAt: string | null;
	certExpiresAt: string | null;
	enrollmentExpiresAt: string | null;
	/** Conteneurs présents ; les absents restent en base. */
	containers: number;
}

export interface HostsResponse {
	/** Faux tant que le port agents est éteint (pas de HUB_AGENT_CA_FILE). */
	agentsEnabled: boolean;
	serverUrl: string;
	pin: string;
	hosts: AgentHost[];
}

/** Sans valeurs de labels : seulement combien, et combien masqués sur l'hôte. */
export interface Container {
	id: string;
	name: string;
	image: string;
	state: string;
	status: string;
	composeProject: string;
	composeService: string;
	composeDir: string;
	labels: number;
	maskedLabels: number;
}

/** Le code n'est montré qu'une fois : le serveur n'en garde que l'empreinte. */
export interface Enrollment {
	hostId: string;
	code: string;
	expiresAt: string;
	pin: string;
	serverUrl: string;
}

export type RemovalPolicy = 'absent_then_archive' | 'absent_only' | 'archive_now';

export interface Discovery {
	followEvents: boolean;
	rescanMinutes: number;
	onRemoval: RemovalPolicy;
	archiveAfterDays: number;
	confirmBelowPercent: number;
	/** Toujours faux : un port publié n'est jamais pris pour une URL utilisable. */
	inferUrlFromPorts: boolean;
}

export interface Settings {
	/** Faux tant que les réglages ne sont pas enregistrés dans PostgreSQL. */
	editable: boolean;
	discovery: Discovery;
}

export interface AuthState {
	/** Vrai tant qu'aucun compte n'existe : la page de connexion propose alors de le créer. */
	setupRequired: boolean;
	authenticated: boolean;
	username?: string;
	/** Les passkeys sont configurées côté serveur (HUB_ORIGIN) : la connexion les propose. */
	passkeys: boolean;
	/** Public : l'écran de connexion l'affiche. */
	displayName: string;
	/** Seulement une fois connecté. */
	startPage?: StartPage;
	widgetRefresh?: WidgetRefresh;
}

export type StartPage = 'home' | 'medias' | 'downloads' | 'infra';
export type WidgetRefresh = 'normal' | 'economy';

/** Section « Général », telle qu'enregistrée. */
export interface General {
	displayName: string;
	startPage: StartPage;
	/** Nom IANA ; vide pour celui du serveur (TZ). */
	timeZone: string;
	widgetRefresh: WidgetRefresh;
	/** Durée de conservation de l'historique des services, en jours. */
	historyDays: HistoryDays;
}

/** Ce que le serveur a reçu de son .env, en lecture seule. Vide : il ne le sait pas. */
export interface About {
	version: string;
	origin: string;
	agentUrl: string;
	host: string;
	serverTimeZone: string;
}

export interface GeneralSettings extends General {
	about: About;
}

export interface PasskeyInfo {
	id: number;
	name: string;
	createdAt: string;
	lastUsedAt: string | null;
	/** Passkey synchronisée (gestionnaire de mots de passe, trousseau…) plutôt que liée à un appareil. */
	backedUp: boolean;
}

export interface SessionInfo {
	id: number;
	/** La session de ce navigateur. */
	current: boolean;
	userAgent: string;
	ip: string;
	createdAt: string;
	lastSeenAt: string;
}

export type BackupFrequency = 'daily' | 'weekly';
export type BackupRetention = '7d4w' | '30d' | 'last3';

/** Une sauvegarde, faite ou en cours ; sans fin et hors cours, elle a été interrompue. */
export interface BackupRun {
	id: number;
	startedAt: string;
	finishedAt: string | null;
	manual: boolean;
	ok: boolean;
	file: string;
	size: number;
	error: string;
}

/** Section « Sauvegarde ». La phrase de passe n'est jamais renvoyée, ni gardée. */
export interface BackupStatus {
	/** Désactivées sur ce serveur (HUB_BACKUP=off) : le reste est vide. */
	off: boolean;
	enabled: boolean;
	frequency: BackupFrequency;
	retention: BackupRetention;
	dir: string;
	/** Vide quand le dossier peut recevoir une sauvegarde. */
	dirError: string;
	configured: boolean;
	keySetAt: string | null;
	running: boolean;
	next: string | null;
	kept: number;
	keptBytes: number;
	runs: BackupRun[];
}

export type NotifyChannel = 'ntfy' | 'smtp';
export type NotifyAlertId = 'service' | 'host' | 'widget' | 'backup' | 'disk' | 'login';

/** Dernier envoi d'un canal, test ou alerte. */
export interface NotifySend {
	at: string;
	ok: boolean;
	test: boolean;
	error: string;
}

/** Section « Notifications ». Ni le sujet ntfy ni le mot de passe SMTP ne reviennent jamais. */
export interface NotifyStatus {
	ntfy: { configured: boolean; url: string; topicHint: string; last: NotifySend | null };
	smtp: {
		configured: boolean;
		host: string;
		port: number;
		username: string;
		passwordSet: boolean;
		from: string;
		to: string;
		last: NotifySend | null;
	};
	alerts: { id: NotifyAlertId; enabled: boolean; delaySeconds: number }[];
	quietHours: { enabled: boolean; from: string; to: string };
	/** Messages gardés pour le résumé du matin. */
	pending: number;
}

/** Formulaire « E-mail » ; un mot de passe vide garde celui enregistré. */
export interface SmtpInput {
	host: string;
	port: number;
	username: string;
	password: string;
	from: string;
	to: string;
}

export interface PublishedPort {
	ip: string;
	public: number;
	private: number;
	type: string;
}

export type ContainerRole = 'main' | 'support' | 'oneshot' | '';

/** Un conteneur de la fiche service ; ses labels ne sont que comptés. */
export interface ServiceContainer {
	id: string;
	name: string;
	image: string;
	state: string;
	stateLabel: string;
	status: string;
	/** Lu dans le statut Docker ; vide sans healthcheck. */
	health: 'healthy' | 'unhealthy' | 'starting' | '';
	ports: PublishedPort[];
	/** Projet Compose, ou nom du conteneur hors Compose. */
	project: string;
	linked: boolean;
	composeProject: string;
	composeService: string;
	/** Vide pour un conteneur disparu. */
	role: ContainerRole;
	labels: number;
	maskedLabels: number;
	firstSeenAt: string;
	removedAt: string | null;
}

export interface ServiceContainers {
	hostId: string;
	hostName: string;
	hostState: AgentState;
	lastSeenAt: string | null;
	containers: ServiceContainer[];
	/** Les derniers disparus, du plus récent au plus ancien ; `removedTotal` les compte tous. */
	removed: ServiceContainer[];
	removedTotal: number;
	/** Présent pour un service mis à part de son projet. */
	split: ContainerSplit | null;
}

/** D'où vient un service mis à part ; `parentSlug` vide si le projet n'a plus de service. */
export interface ContainerSplit {
	project: string;
	service: string;
	since: string;
	parentSlug: string;
	parentName: string;
}

/** Durées de conservation proposées dans Réglages › Général. */
export type HistoryDays = 30 | 90 | 180 | 365;

export type HistoryKind = 'outage' | 'container' | 'version' | 'edit' | 'alert';

/** Un jour de la barre de disponibilité, en minutes relevées. */
export interface HistoryDay {
	/** AAAA-MM-JJ, dans le fuseau du serveur. */
	date: string;
	upMinutes: number;
	downMinutes: number;
	/** Hôte injoignable : ni en ligne ni en panne. */
	unknownMinutes: number;
	/** Moyenne des réponses de l'adresse ce jour-là. */
	latencyMs: number | null;
	/** Pannes commencées ce jour-là. */
	outages: number;
}

/** Une ligne de la chronologie ; les champs après `action` dépendent de `kind`. */
export interface HistoryEvent {
	id: number;
	at: string;
	kind: HistoryKind;
	/**
	 * outage : down, up ; container : start, die, restart, oom ; version : changed ;
	 * edit : le type d'audit (service_updated…) ; alert : sent, recovery.
	 */
	action: string;
	reason?: string;
	/** Durée d'une panne, sur ses deux bouts ; absente tant qu'elle dure. */
	minutes?: number;
	container?: string;
	exitCode?: number;
	from?: string;
	to?: string;
	image?: string;
	by?: string;
	alert?: string;
	title?: string;
	/** ntfy, smtp, ou digest quand elle attend le résumé du matin. */
	via?: string[];
}

/** GET /api/v1/services/{slug}/history. */
export interface ServiceHistory {
	since: string;
	retentionDays: HistoryDays;
	/** Les 90 derniers jours, du plus ancien au plus récent. */
	days: HistoryDay[];
	/** Événements gardés par type, quel que soit le filtre. */
	counts: Partial<Record<HistoryKind, number>>;
	total: number;
	offset: number;
	limit: number;
	events: HistoryEvent[];
}
