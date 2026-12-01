const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;

/**
 * Arma la URL de una imagen en Cloudinary.
 * @param {string} publicId - ej: "taller/foto-taller" (con carpeta, sin extensión)
 * @param {string} transform - transformaciones de Cloudinary
 */
export const cld = (publicId, transform = 'f_auto,q_auto') =>
  `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transform}/${publicId}`;