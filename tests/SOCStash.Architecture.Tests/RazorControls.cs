// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Razor.Language;
using Microsoft.AspNetCore.Razor.Language.Intermediate;
using Element = Microsoft.AspNetCore.Razor.Language.Intermediate.MarkupElementIntermediateNode;

namespace SOCStash.Architecture.Tests;

/// <summary>Inspect Razor before the compiler folds static HTML into markup blocks.</summary>
internal sealed class RazorControls(string path, string source) : IntermediateNodePassBase, IRazorOptimizationPass
{
    private readonly List<string> _errors = [];
    private readonly HashSet<string> _wrappers = new(StringComparer.Ordinal);
    private readonly HashSet<string> _labels = new(StringComparer.Ordinal);

    private static readonly Dictionary<string, string> Owners = new(StringComparer.Ordinal)
    {
        ["action-menu"] = "ActionMenu",
        ["evidence-options"] = "EvidenceChoices",
        ["field-summary"] = "FieldSummary",
        ["delete-actions"] = "DeleteActions",
        ["confirmation-dialog"] = "ConfirmationDialog",
        ["toast-stack"] = "ToastStack",
        ["toast"] = "ToastStack",
        ["settings-error"] = "SettingsError",
    };

    internal static IEnumerable<string> RequiredFiles => Owners.Values.Select(OwnerFile).Distinct();

    internal static string[] Check(string path, string source)
    {
        var pass = new RazorControls(path, source);
        var engine = RazorProjectEngine.Create(RazorConfiguration.Default, RazorProjectFileSystem.Create("."),
            builder => builder.Features.Add(pass));
        // No tag helpers. Component calls retain their authored tag and parameter names.
        engine.Process(RazorSourceDocument.Create(source, "/" + path), RazorFileKind.Component,
            [], TagHelperCollection.Empty);
        return [.. pass._errors];
    }

    protected override void ExecuteCore(RazorCodeDocument doc, DocumentIntermediateNode node, CancellationToken token)
    {
        foreach (var label in Elements(node).Where(e => e.TagName == "label"))
        {
            if (Attribute(label, "for") is { Length: > 0 } id && HasText(label)) _labels.Add(id);
        }
        Visit(node, false);
        if (Owns("DeleteActions") && !Elements(node).Any(DismissButton))
            _errors.Add($"{path}: Missing focused dismiss button");
        foreach (var (name, owner) in Owners)
            if (Owns(owner) && !_wrappers.Contains(name))
                _errors.Add($"{path}: Missing shared wrapper .{name}");
    }

    private static IEnumerable<Element> Elements(IntermediateNode node)
    {
        foreach (var child in node.Children)
        {
            if (child is Element element) yield return element;
            foreach (var nested in Elements(child)) yield return nested;
        }
    }

    private void Visit(IntermediateNode node, bool insideLabel)
    {
        if (node is HtmlAttributeIntermediateNode) return;
        if (node is HtmlContentIntermediateNode && Text(node).Any(char.IsLetter))
            Report(node, "Localize visible text");
        if (node is Element element)
        {
            CheckElement(element, insideLabel);
            insideLabel |= element.TagName == "label" && HasText(element);
        }
        foreach (var child in node.Children) Visit(child, insideLabel);
    }

    private void CheckElement(Element element, bool insideLabel)
    {
        var tag = element.TagName;
        if (tag.Equals("style", StringComparison.OrdinalIgnoreCase) || Attribute(element, "style") != null)
            Report(element, "Use a shared stylesheet");
        if (tag == "svg" && !Owns("Icon") && !Owns("SettingsError"))
            Report(element, "Use Icon");
        if (Attribute(element, "class") is { } classes)
        {
            foreach (var name in classes.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries))
            {
                if (!Owners.TryGetValue(name, out var owner)) continue;
                if (Owns(owner)) _wrappers.Add(name);
                else Report(element, $"Use {owner} for .{name}");
            }
        }
        if (tag != "ActionMenu" && (Attribute(element, "popover") is "auto" or ""
            || Attribute(element, "role") == "menu")
            && !Owns("ActionMenu"))
            Report(element, "Use ActionMenu");
        CheckBindings(element, insideLabel);
    }

    private void CheckBindings(Element element, bool insideLabel)
    {
        var tag = element.TagName;
        foreach (var name in new[] { "title", "aria-label", "placeholder", "alt" })
        {
            if (Attribute(element, name) is { } value && !value.Contains('@') && value.Any(char.IsLetter))
                Report(element, $"Localize {name}");
        }

        if (tag is "dialog" or "ConfirmationDialog") CheckDialog(element);
        if (Named(element)) return;
        if (tag == "button" && !HasText(element)) Report(element, "Button needs an accessible name");
        if (tag is "input" or "textarea" or "select" && !insideLabel && Attribute(element, "type") != "hidden"
            && !_labels.Contains(Attribute(element, "id") ?? ""))
        {
            // The query editor's label is supplied by TemplatePanel using its Id parameter.
            if (tag != "textarea" || !Owns("QueryEditor") || Attribute(element, "id") != "@Id")
                Report(element, $"Provide a label for {tag}");
        }
    }

    private void CheckDialog(Element element)
    {
        if (element.TagName == "dialog")
        {
            if (!Named(element)) Report(element, "Provide a dialog label");
            if (!Owns("ConfirmationDialog")
                && !(Owns("EvidenceDialog") && Attribute(element, "id") == "section-dialog") &&
                !(Attribute(element, "class") == "template-picker" &&
                    path is "SOCStash.Browser.Firefox/Stashes/OutcomePanel.razor"
                        or "SOCStash.Browser.Firefox/Templates/TemplatePanel.razor"))
                Report(element, "Use ConfirmationDialog");
            return;
        }

        if (string.IsNullOrWhiteSpace(Attribute(element, "LabelledBy")))
            Report(element, "Provide LabelledBy");
        if (!Elements(element).Any(e => DismissButton(e) || e.TagName == "DeleteActions"
            && Attribute(e, "AutoFocus") is "" or "true" && Attribute(e, "Cancel") is { Length: > 0 }))
            Report(element, "Provide focused DeleteActions or a data-dismiss button with a handler");
    }

    private bool DismissButton(Element e) => e.TagName == "button" && Attribute(e, "data-dismiss") != null
        && Attribute(e, "autofocus") is not (null or "false") && Attribute(e, "@onclick") is { Length: > 0 };

    private static string OwnerFile(string name) => $"SOCStash.Browser.Common/{name}.razor";
    private bool Owns(string name) => path == OwnerFile(name);

    private bool HasText(IntermediateNode node) => node.Children.Any(child =>
        child is CSharpExpressionIntermediateNode ||
        child is HtmlContentIntermediateNode && !string.IsNullOrWhiteSpace(Text(child)) ||
        child is Element e && e.TagName is not ("input" or "textarea" or "select")
            && Attribute(e, "aria-hidden") != "true" && HasText(e));

    private bool Named(Element element) =>
        !string.IsNullOrWhiteSpace(Attribute(element, "aria-label")) ||
        !string.IsNullOrWhiteSpace(Attribute(element, "aria-labelledby"));

    private string? Attribute(Element element, string name)
    {
        var attribute = element.Attributes.FirstOrDefault(a => a.AttributeName.Equals(name,
            StringComparison.OrdinalIgnoreCase));
        if (attribute is null) return null;
        var text = Text(attribute);
        var index = text.IndexOf('=');
        return index == -1 ? "" : text[(index + 1)..].Trim().Trim('"', '\'');
    }

    private string Text(IntermediateNode node) =>
        node.Source is { } span ? source.Substring(span.AbsoluteIndex, span.Length) : "";

    private void Report(IntermediateNode node, string reason) =>
        _errors.Add($"{path}:{node.Source?.LineIndex + 1}: {reason}");
}
