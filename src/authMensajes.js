export function mensajeAuth(error) {
  if (error?.code === 'over_email_send_rate_limit' || /email rate limit exceeded/i.test(error?.message || '')) return 'Se alcanzó el límite de correos de confirmación. Espera antes de volver a intentarlo o inicia sesión si ya confirmaste tu cuenta.';
  if (error?.code === 'invalid_credentials') return 'El correo o la contraseña no son correctos.';
  if (error?.code === 'email_not_confirmed') return 'Confirma tu correo antes de iniciar sesión.';
  return 'No se pudo completar la operación. Comprueba tus datos y tu conexión e inténtalo de nuevo.';
}
