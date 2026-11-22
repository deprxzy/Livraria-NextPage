using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace LivrariaPIM.DTOs;

public sealed class CheckoutPedidoDTO
{
    [Required, MaxLength(120)] public string Nome { get; set; } = "";
    [Required, EmailAddress, MaxLength(254)] public string Email { get; set; } = "";
    [Required, MaxLength(20)] public string Telefone { get; set; } = "";
    [Required, RegularExpression(@"^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$")] public string Cpf { get; set; } = "";
    [Required, RegularExpression(@"^\d{5}-?\d{3}$")] public string Cep { get; set; } = "";
    [Required, MaxLength(150)] public string Rua { get; set; } = "";
    [Required, MaxLength(20)] public string Numero { get; set; } = "";
    [MaxLength(120)] public string Complemento { get; set; } = "";
    [Required, MaxLength(100)] public string Bairro { get; set; } = "";
    [Required, MaxLength(100)] public string Cidade { get; set; } = "";
    [Required, RegularExpression("^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$")]
    public string Estado { get; set; } = "";
    [Required, RegularExpression("^(cartao|pix|boleto)$")] public string MetodoPagamento { get; set; } = "";
    [RegularExpression(@"^\d{4}$")] public string? CartaoFinal { get; set; }
    [Range(1,12)] public int? Parcelas { get; set; }

    public string? ValidateAndNormalize()
    {
        Telefone = Regex.Replace(Telefone, @"\D", "");
        if (Telefone.Length is < 10 or > 11) return "Informe um telefone com DDD.";
        if (MetodoPagamento == "cartao" && (string.IsNullOrWhiteSpace(CartaoFinal) || Parcelas is null))
            return "Informe o final do cartão e a quantidade de parcelas.";
        Nome = Nome.Trim(); Email = Email.Trim(); Cpf = Regex.Replace(Cpf, @"\D", "");
        Cep = Regex.Replace(Cep, @"\D", ""); Rua = Rua.Trim(); Numero = Numero.Trim();
        Complemento = Complemento?.Trim() ?? ""; Bairro = Bairro.Trim(); Cidade = Cidade.Trim();
        if (MetodoPagamento != "cartao") { CartaoFinal = null; Parcelas = null; }
        return null;
    }
}
public static class PedidoCheckoutStorage
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);
    public static string Write(CheckoutPedidoDTO data) => JsonSerializer.Serialize(data, Options);
    public static CheckoutPedidoDTO? Read(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try { return JsonSerializer.Deserialize<CheckoutPedidoDTO>(json, Options); }
        catch (JsonException) { return null; }
    }
}
