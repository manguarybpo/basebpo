insert into public.user_roles (user_id, role)
select u.id,
  case u.email
    when 'iago.carvalho1@mail.uft.edu.br' then 'admin'::app_role
    when 'marina@bpoflow.com.br' then 'bpo'::app_role
    else 'cliente'::app_role
  end
from auth.users u
where u.email in ('iago.carvalho1@mail.uft.edu.br','marina@bpoflow.com.br','joao@fazendasrita.com.br','financeiro@boapraca.com.br','ana@anafarias.design')
on conflict (user_id, role) do nothing;