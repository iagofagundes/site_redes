function temApenas(texto, permitidos) {
    return texto.length > 0 && [...texto].every(caractere => permitidos.includes(caractere));
}

function lerIPv4(ip) {
    const octetos = ip.split(".");
    if (octetos.length !== 4 || octetos.some(octeto =>
        octeto.length > 3 || !temApenas(octeto, "0123456789") || Number(octeto) > 255
    )) {
        throw new Error("Digite um IPv4 válido, como 192.168.1.10.");
    }
    return octetos.map(Number);
}

function lerIPv6(ip) {
    let endereco;
    try {
        if (!temApenas(ip.toLowerCase(), "0123456789abcdef:.")) throw new Error();
        // O navegador valida o IPv6 e converte um eventual final IPv4 em hexadecimal.
        endereco = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
    } catch {
        throw new Error("Digite um IPv6 válido, como 2001:db8::1.");
    }

    const [inicio, fim] = endereco.split("::");
    const grupos = inicio ? inicio.split(":") : [];
    if (fim !== undefined) {
        const finais = fim ? fim.split(":") : [];
        const zeros = 8 - grupos.length - finais.length;
        grupos.push(...Array(zeros).fill("0"), ...finais);
    }
    return grupos.map(grupo => parseInt(grupo, 16));
}

function converterHexadecimal(texto) {
    const hex = texto.toUpperCase();
    if (hex.includes(":")) return lerIPv6(hex)
        .map(grupo => grupo.toString(2).padStart(16, "0")).join(":");

    const digitos = hex.startsWith("0X") ? hex.slice(2) : hex;
    const grupos = digitos.split(".");
    if (grupos.some(grupo => !temApenas(grupo, "0123456789ABCDEF"))) {
        throw new Error("Digite um hexadecimal válido, como C0.A8.01.0A ou 0xFF.");
    }

    return grupos.map(grupo => [...grupo].map(digito =>
        parseInt(digito, 16).toString(2).padStart(4, "0")
    ).join("")).join(".");
}

const buscar = id => document.getElementById(id);
const modo = buscar("conversion-mode");
const entrada = buscar("ip");
const erro = buscar("ip-error");
const resultados = buscar("results");
const aviso = buscar("converter-status");

function converter(evento) {
    evento?.preventDefault();
    aviso.textContent = "";

    const ip = entrada.value.trim();
    const ipv6 = ip.includes(":");
    try {
        if (modo.value === "hex") {
            buscar("binary").textContent = converterHexadecimal(ip);
        } else {
            const valores = ipv6 ? lerIPv6(ip) : lerIPv4(ip);
            const separador = ipv6 ? ":" : ".";
            const formatar = (base, largura) => valores
                .map(valor => valor.toString(base).padStart(largura, "0"))
                .join(separador);

            buscar("binary").textContent = formatar(2, ipv6 ? 16 : 8);
            buscar("hex").textContent = formatar(16, ipv6 ? 4 : 2).toUpperCase();
        }
        entrada.removeAttribute("aria-invalid");
        erro.textContent = "";
        resultados.hidden = false;
        if (evento) aviso.textContent = "Conversão concluída.";
    } catch (falha) {
        entrada.setAttribute("aria-invalid", "true");
        erro.textContent = falha.message;
        resultados.hidden = true;
        entrada.focus();
    }
}

buscar("ip-form").addEventListener("submit", converter);
modo.addEventListener("change", () => {
    const hexadecimal = modo.value === "hex";
    buscar("input-label").textContent = hexadecimal ? "Valor hexadecimal" : "Endereço IP";
    buscar("ip-hint").hidden = hexadecimal;
    buscar("hex-hint").hidden = !hexadecimal;
    buscar("hex-panel").hidden = hexadecimal;
    if (hexadecimal && !erro.textContent && buscar("hex").textContent) {
        entrada.value = buscar("hex").textContent;
    } else {
        entrada.value = hexadecimal ? "C0.A8.01.0A" : "192.168.1.10";
    }
    converter();
});
document.querySelectorAll("[data-copy]").forEach(botao => {
    botao.addEventListener("click", async () => {
        const saida = buscar(botao.dataset.copy);
        try {
            await navigator.clipboard.writeText(saida.textContent);
            aviso.textContent = "Resultado copiado.";
        } catch {
            const intervalo = document.createRange();
            intervalo.selectNodeContents(saida);
            const selecao = window.getSelection();
            selecao.removeAllRanges();
            selecao.addRange(intervalo);
            aviso.textContent = "Resultado selecionado. Use o atalho de copiar.";
        }
    });
});

converter();
