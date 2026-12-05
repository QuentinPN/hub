import type { ServiceStatus } from './api/types';

interface StatusStyle {
	label: string;
	color: string;
}

// « inconnu » est gris, jamais rouge : un agent muet n'est pas une panne du service.
const styles: Record<ServiceStatus, StatusStyle> = {
	online: { label: 'En ligne', color: 'var(--status-online)' },
	degraded: { label: 'Dégradé', color: 'var(--status-degraded)' },
	down: { label: 'Arrêté', color: 'var(--status-down)' },
	unknown: { label: 'Inconnu', color: 'var(--status-unknown)' },
	config_required: { label: 'Configuration requise', color: 'var(--status-unknown)' }
};

export const statusStyle = (status: ServiceStatus): StatusStyle => styles[status];

/**
 * À signaler à l'utilisateur : tout sauf « en ligne » et « configuration requise » (le service
 * tourne, il ne manque que son adresse). « Inconnu » est signalé, en gris : un favori qui n'est
 * plus vu en ligne compte, même si ce n'est pas une panne avérée. Même règle que le compteur
 * « en ligne » du serveur (pgstore).
 */
export const needsAttention = (status: ServiceStatus): boolean =>
	status !== 'online' && status !== 'config_required';
