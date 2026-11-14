using System;
using System.Security.Cryptography;
using System.Text;

namespace LivrariaPIM.Utils
{
    public class HashHelper
    {
        private const int Iteracoes = 600000;
        private const int TamanhoSalt = 16;
        private const int TamanhoHash = 32;

        public static string GerarHash(string senha)
        {
            byte[] salt = RandomNumberGenerator.GetBytes(TamanhoSalt);

            byte[] hash = Rfc2898DeriveBytes.Pbkdf2(
                senha,
                salt,
                Iteracoes,
                HashAlgorithmName.SHA256,
                TamanhoHash
            );

            return $"PBKDF2-SHA256${Iteracoes}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
        }

        public static bool VerificarHash(string senha, string hashArmazenado)
        {
            if (string.IsNullOrEmpty(hashArmazenado))
                return false;

            // Compatibilidade com senhas antigas em SHA-256
            if (!hashArmazenado.StartsWith("PBKDF2-SHA256$"))
            {
                byte[] hashAntigo = SHA256.HashData(
                    Encoding.UTF8.GetBytes(senha)
                );

                byte[] hashDigitado = Encoding.ASCII.GetBytes(
                    Convert.ToHexString(hashAntigo).ToLowerInvariant()
                );

                byte[] hashSalvo = Encoding.ASCII.GetBytes(
                    hashArmazenado.ToLowerInvariant()
                );

                return CryptographicOperations.FixedTimeEquals(
                    hashDigitado,
                    hashSalvo
                );
            }

            try
            {
                string[] partes = hashArmazenado.Split('$');

                if (partes.Length != 4)
                    return false;

                int iteracoes = int.Parse(partes[1]);

                if (iteracoes < 10000 || iteracoes > 1000000)
                    return false;

                byte[] salt = Convert.FromBase64String(partes[2]);
                byte[] hashOriginal = Convert.FromBase64String(partes[3]);

                if (salt.Length != TamanhoSalt ||
                    hashOriginal.Length != TamanhoHash)
                    return false;

                byte[] hashDigitado = Rfc2898DeriveBytes.Pbkdf2(
                    senha,
                    salt,
                    iteracoes,
                    HashAlgorithmName.SHA256,
                    hashOriginal.Length
                );

                return CryptographicOperations.FixedTimeEquals(
                    hashDigitado,
                    hashOriginal
                );
            }
            catch
            {
                return false;
            }
        }

        public static bool PrecisaAtualizarHash(string hash)
        {
            return !hash.StartsWith("PBKDF2-SHA256$");
        }
    }
}
