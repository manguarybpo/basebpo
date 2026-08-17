REVOKE EXECUTE ON FUNCTION public.has_client_access(uuid, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_client_access(uuid, text) TO authenticated, service_role;