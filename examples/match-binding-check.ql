set code = 15;

match (code) {
    case x when (x > 10) {
        emit("Binding Guard Passed");
    }
    default {
        emit("Default");
    }
}
