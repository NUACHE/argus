import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { faqs } from "@/lib/help-data";

export function FaqAccordion() {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">Frequently asked questions</h2>

      <Accordion type="single" collapsible className="mt-2">
        {faqs.map((faq) => (
          <AccordionItem key={faq.question} value={faq.question} className="border-border/70">
            <AccordionTrigger className="py-4 text-sm font-semibold hover:no-underline">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Card>
  );
}
