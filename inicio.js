(() => {
  // Las URL compartidas antes de la portada siguen apuntando al CV estándar.
  const resumeSections = ['perfil', 'proyectos', 'credenciales', 'contacto', 'malla', 'formacion', 'habilidades', 'sobre-mi', 'trayectoria'];
  if (resumeSections.includes(location.hash.slice(1))) {
    location.replace('estandar.html' + location.hash);
  }
})();
