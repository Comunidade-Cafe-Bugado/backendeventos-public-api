-- ============================================================================
-- Cria, no eventos-dev, o usuário que esta API usa para ler o banco.
--
-- Onde rodar: Supabase > projeto eventos-dev > SQL Editor.
-- NÃO rode em produção: lá o usuário já existe, e este script para sozinho.
--
-- O usuário nasce sem login. A senha é definida depois, à parte, para nunca
-- ficar neste arquivo. Passo a passo: docs/BANCO_DE_DADOS.md.
--
-- Ele lê só as tabelas que a API usa. Tabela nova precisa de um GRANT e de uma
-- POLICY na migração do eventosBackend.
-- ============================================================================

BEGIN;

DO $do$
DECLARE
  sem_rls text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'public_api_readonly') THEN
    RAISE EXCEPTION 'public_api_readonly já existe. Confira se você está no projeto eventos-dev. Nada foi alterado.';
  END IF;

  -- Sem o RLS, a POLICY não vale e o usuário leria até os eventos não publicados.
  SELECT string_agg(relname, ', ') INTO sem_rls
  FROM pg_class
  WHERE relnamespace = 'public'::regnamespace AND NOT relrowsecurity
    AND relname IN ('eventos', 'evento_tags', 'tags', 'contribuintes', 'comunidades',
                    'galeria_albuns', 'galeria_fotos', 'user_profiles');
  IF sem_rls IS NOT NULL THEN
    RAISE EXCEPTION 'Tabelas sem ROW LEVEL SECURITY: %. Nada foi alterado.', sem_rls;
  END IF;
END
$do$;

CREATE ROLE public_api_readonly NOLOGIN;

-- Permite conferir o acesso com SET ROLE, sem herdar nada deste usuário.
GRANT public_api_readonly TO CURRENT_USER WITH SET TRUE, INHERIT FALSE;

GRANT USAGE ON SCHEMA public TO public_api_readonly;

GRANT SELECT ON
  public.eventos,
  public.evento_tags,
  public.tags,
  public.contribuintes,
  public.comunidades,
  public.galeria_albuns,
  public.galeria_fotos
TO public_api_readonly;

-- Só as colunas que a API pede: a tabela tem dados pessoais. Como na produção,
-- não há POLICY, então nenhuma linha aparece e os nomes saem vazios na galeria.
GRANT SELECT (user_id, nome, sobrenome) ON public.user_profiles TO public_api_readonly;

-- Com o RLS ligado, o GRANT sozinho devolve uma lista vazia.
CREATE POLICY eventos_api_publica ON public.eventos
  FOR SELECT TO public_api_readonly USING (status = 'publicado');
CREATE POLICY evento_tags_api_publica ON public.evento_tags
  FOR SELECT TO public_api_readonly USING (true);
CREATE POLICY tags_api_publica ON public.tags
  FOR SELECT TO public_api_readonly USING (true);
CREATE POLICY contribuintes_api_publica ON public.contribuintes
  FOR SELECT TO public_api_readonly USING (true);
CREATE POLICY comunidades_api_publica ON public.comunidades
  FOR SELECT TO public_api_readonly USING (true);
CREATE POLICY galeria_albuns_api_publica ON public.galeria_albuns
  FOR SELECT TO public_api_readonly USING (true);
CREATE POLICY galeria_fotos_api_publica ON public.galeria_fotos
  FOR SELECT TO public_api_readonly USING (true);

COMMIT;
