-- Services archivés nés de conteneurs jetables (tâches de CI, essais « docker run ») : hors
-- Compose, présents moins d'une heure, jamais modifiés par l'utilisateur. La découverte
-- n'en crée plus ; ceux d'avant partent, avec leur historique.
DELETE FROM services s
WHERE archived_at IS NOT NULL AND discovery_key IS NOT NULL
	AND absent_since - created_at < interval '1 hour'
	AND updated_at = created_at AND NOT force_visible
	AND NOT EXISTS (SELECT 1 FROM service_links l WHERE l.service_slug = s.slug)
	AND NOT EXISTS (SELECT 1 FROM widget_connections w WHERE w.service_slug = s.slug)
	AND NOT EXISTS (SELECT 1 FROM containers c WHERE c.host_id = s.host_id
		AND c.compose_project <> '' AND c.compose_project = split_part(s.discovery_key, '/', 1));
